'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine } from 'recharts';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

type Material = 'rc' | 'steel' | 'timber';
type Support = 'simply_supported' | 'cantilever' | 'fixed_fixed' | 'propped_cantilever';
type LoadType = 'point' | 'udl' | 'triangular' | 'moment';

interface Load {
  id: number;
  type: LoadType;
  magnitude: number;
  position: number;
  length: number;
  toEnd: boolean; // distributed load runs to the end of the beam
}

interface Result {
  reactions: { R_A: number; R_B: number; M_A: number; M_B: number };
  critical_values: { max_shear_force: number; max_bending_moment: number; max_deflection_mm: number };
  x_coords: number[];
  shear_force: number[];
  bending_moment: number[];
  deflection_mm: number[];
}

const MATERIALS: { id: Material; label: string }[] = [
  { id: 'rc', label: 'Concrete' },
  { id: 'steel', label: 'Steel' },
  { id: 'timber', label: 'Timber' },
];

const SUPPORTS: { id: Support; label: string }[] = [
  { id: 'simply_supported', label: 'Simply supported' },
  { id: 'cantilever', label: 'Cantilever' },
  { id: 'fixed_fixed', label: 'Fixed at both ends' },
  { id: 'propped_cantilever', label: 'Propped cantilever' },
];

const LOAD_TYPES: { id: LoadType; label: string; unit: string }[] = [
  { id: 'point', label: 'Point load', unit: 'kN' },
  { id: 'udl', label: 'Uniform load', unit: 'kN/m' },
  { id: 'triangular', label: 'Triangular load', unit: 'kN/m' },
  { id: 'moment', label: 'Moment (clockwise)', unit: 'kNm' },
];

const DIAGRAMS = [
  { key: 'shear_force', title: 'Shear force (kN)', color: '#f87171' },
  { key: 'bending_moment', title: 'Bending moment (kNm)', color: '#38bdf8' },
  { key: 'deflection_mm', title: 'Deflection (mm)', color: '#34d399' },
] as const;

const CONCRETE_NOTE =
  'Concrete deflection is for an uncracked section without creep. The real long-term deflection can be several times larger.';

const FIELD =
  'w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-sky-400 focus:outline-none';
const CARD = 'rounded-2xl border border-slate-800 bg-slate-900/70 p-5';

const isSpread = (type: LoadType) => type === 'udl' || type === 'triangular';

// Returns the first thing wrong with the inputs, or an empty string
function findProblem(material: Material, span: number, width: number, depth: number, fc: number, e: number, ix: number, loads: Load[]) {
  if (!(span > 0)) return 'Enter a span greater than 0.';
  if (material === 'steel') {
    if (!(ix > 0)) return 'Enter a section Ix greater than 0.';
  } else {
    if (!(width > 0) || !(depth > 0)) return 'Enter a width and depth greater than 0.';
    if (material === 'rc' && !(fc > 0)) return 'Enter a concrete strength greater than 0.';
    if (material === 'timber' && !(e > 0)) return 'Enter a timber E greater than 0.';
  }
  for (const [i, load] of loads.entries()) {
    const name = `Load ${i + 1}`;
    if (!Number.isFinite(load.magnitude)) return `${name}: enter its size.`;
    if (!(load.position >= 0 && load.position <= span)) return `${name}: the position must be between 0 and ${span} m.`;
    if (isSpread(load.type)) {
      if (load.position >= span) return `${name}: it must start before the end of the beam.`;
      if (!load.toEnd && !(load.length > 0 && load.position + load.length <= span + 1e-9))
        return `${name}: the length must be above 0 and end on the beam.`;
    }
  }
  return '';
}

function NumberField({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  // Keeps exactly what is being typed, so a box can be cleared or start with a minus
  const [draft, setDraft] = useState<string | null>(null);

  return (
    <label className="block text-xs text-slate-400">
      {label}
      <input
        type="number"
        step="any"
        value={draft ?? (Number.isFinite(value) ? String(value) : '')}
        onChange={(e) => {
          setDraft(e.target.value);
          onChange(e.target.value === '' ? NaN : Number(e.target.value));
        }}
        onBlur={() => setDraft(null)}
        className={`${FIELD} mt-1`}
      />
    </label>
  );
}

function BeamView({ span, support, loads }: { span: number; support: Support; loads: Load[] }) {
  const mountRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<{ span: number; position: THREE.Vector3; target: THREE.Vector3 } | null>(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount || !(span > 0)) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x020617);
    const camera = new THREE.PerspectiveCamera(40, mount.clientWidth / mount.clientHeight, 0.1, 1000);
    camera.position.set(span / 2, span * 0.3, span * 1.05);

    const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    mount.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 0.9));
    const sun = new THREE.DirectionalLight(0xffffff, 1.2);
    sun.position.set(5, 10, 8);
    scene.add(sun);

    const addBox = (w: number, h: number, d: number, x: number, y: number, color: number) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color }));
      mesh.position.set(x, y, 0);
      scene.add(mesh);
    };
    const addPin = (x: number) => {
      const mesh = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.4, 4), new THREE.MeshStandardMaterial({ color: 0x64748b }));
      mesh.position.set(x, -0.35, 0);
      scene.add(mesh);
    };
    const addArrow = (x: number, height: number, color: number) => {
      scene.add(
        new THREE.ArrowHelper(new THREE.Vector3(0, -1, 0), new THREE.Vector3(x, 0.15 + height, 0), height, color, 0.18, 0.12)
      );
    };

    addBox(span, 0.3, 0.3, span / 2, 0, 0x94a3b8);

    if (support === 'simply_supported') addPin(0);
    else addBox(0.15, 1, 0.7, 0, 0, 0x475569);
    if (support === 'simply_supported' || support === 'propped_cantilever') addPin(span);
    if (support === 'fixed_fixed') addBox(0.15, 1, 0.7, span, 0, 0x475569);

    loads.forEach((load) => {
      if (!(load.position >= 0 && load.position <= span)) return;
      if (load.type === 'point') addArrow(load.position, 1.2, 0xf87171);
      else if (load.type === 'moment') {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(0.4, 0.035, 8, 40, Math.PI * 1.5),
          new THREE.MeshStandardMaterial({ color: 0xc084fc })
        );
        ring.position.set(load.position, 0, 0.2);
        scene.add(ring);
      } else {
        const length = Math.min(load.length, span - load.position);
        if (!(length > 0)) return;
        const count = Math.max(4, Math.round(length * 3));
        for (let i = 0; i <= count; i++) {
          const ratio = i / count;
          const height = load.type === 'udl' ? 0.7 : 0.2 + ratio * 0.8;
          addArrow(load.position + ratio * length, height, load.type === 'udl' ? 0x38bdf8 : 0xfbbf24);
        }
      }
    });

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(span / 2, 0.2, 0);
    // Keep the user's rotation and zoom unless the span changed
    if (viewRef.current?.span === span) {
      camera.position.copy(viewRef.current.position);
      controls.target.copy(viewRef.current.target);
    }
    const render = () => renderer.render(scene, camera);
    controls.addEventListener('change', render);
    controls.update();
    render();

    const resize = new ResizeObserver(() => {
      if (!mount.clientWidth || !mount.clientHeight) return; // hidden tab
      camera.aspect = mount.clientWidth / mount.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(mount.clientWidth, mount.clientHeight);
      render();
    });
    resize.observe(mount);

    return () => {
      viewRef.current = { span, position: camera.position.clone(), target: controls.target.clone() };
      resize.disconnect();
      controls.dispose();
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          object.geometry.dispose();
          (object.material as THREE.Material).dispose();
        }
      });
      renderer.dispose();
      renderer.forceContextLoss();
      mount.removeChild(renderer.domElement);
    };
  }, [span, support, loads]);

  return <div ref={mountRef} id="beam-view" className="h-64 w-full overflow-hidden rounded-xl" />;
}

export default function BeamAnalysisTool() {
  const [material, setMaterial] = useState<Material>('rc');
  const [support, setSupport] = useState<Support>('simply_supported');
  const [span, setSpan] = useState(6);
  const [width, setWidth] = useState(300);
  const [depth, setDepth] = useState(500);
  const [fc, setFc] = useState(25);
  const [eTimber, setETimber] = useState(11000);
  const [ix, setIx] = useState(33740);
  const [loads, setLoads] = useState<Load[]>([
    { id: 1, type: 'point', magnitude: 25, position: 3, length: 0, toEnd: false },
    { id: 2, type: 'udl', magnitude: 12, position: 0, length: 6, toEnd: true },
  ]);

  const [solved, setSolved] = useState<{ key: string; data: Result } | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Memoised so the 3D view is only rebuilt when the loads or span change
  const effectiveLoads = useMemo(
    () => loads.map((l) => (isSpread(l.type) && l.toEnd ? { ...l, length: span - l.position } : l)),
    [loads, span]
  );
  const problem = findProblem(material, span, width, depth, fc, eTimber, ix, loads);

  const payload = {
    material_type: material,
    support,
    span,
    width,
    depth,
    fc,
    E_timber: eTimber,
    Ix: ix,
    loads: effectiveLoads,
  };
  const key = JSON.stringify(payload);
  // Results are hidden as soon as any input changes, so they never go stale
  const result = !problem && solved?.key === key ? solved.data : null;

  const updateLoad = (id: number, change: Partial<Load>) =>
    setLoads(loads.map((l) => (l.id === id ? { ...l, ...change } : l)));

  const addLoad = () =>
    setLoads([...loads, { id: Date.now(), type: 'point', magnitude: 10, position: span / 2, length: 0, toEnd: false }]);

  const analyze = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/analyze/beam', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: key,
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Analysis failed');
      setSolved({ key, data: json.data });
    } catch (err) {
      setSolved(null);
      setError(err instanceof Error ? err.message : 'Analysis failed');
    } finally {
      setLoading(false);
    }
  };

  const summary = result
    ? [
        ['Max shear', `${result.critical_values.max_shear_force.toFixed(1)} kN`],
        ['Max moment', `${result.critical_values.max_bending_moment.toFixed(1)} kNm`],
        ['Max deflection', `${result.critical_values.max_deflection_mm.toFixed(2)} mm`],
        ['Reaction A', `${result.reactions.R_A.toFixed(1)} kN`],
        ['Reaction B', `${result.reactions.R_B.toFixed(1)} kN`],
        ['End moment A', `${result.reactions.M_A.toFixed(1)} kNm`],
        ['End moment B', `${result.reactions.M_B.toFixed(1)} kNm`],
      ]
    : [];

  const downloadPdf = () => {
    if (!result) return;
    const doc = new jsPDF();
    doc.setFontSize(14);
    doc.text('Haya Structures: beam analysis', 14, 16);
    doc.setFontSize(9);
    doc.text(`Date: ${new Date().toLocaleDateString()}`, 14, 22);

    const canvas = document.querySelector<HTMLCanvasElement>('#beam-view canvas');
    if (canvas) doc.addImage(canvas.toDataURL('image/png'), 'PNG', 14, 26, 182, (182 * canvas.height) / canvas.width);
    const top = canvas ? 30 + (182 * canvas.height) / canvas.width : 28;

    const section =
      material === 'steel' ? `Ix = ${ix} cm4` : `${width} x ${depth} mm, ${material === 'rc' ? `fc = ${fc}` : `E = ${eTimber}`} MPa`;

    autoTable(doc, {
      startY: top,
      head: [['Item', 'Value']],
      body: [
        ['Material', MATERIALS.find((m) => m.id === material)!.label],
        ['Support', SUPPORTS.find((s) => s.id === support)!.label],
        ['Span', `${span} m`],
        ['Section', section],
        ...effectiveLoads.map((l, i) => {
          const type = LOAD_TYPES.find((t) => t.id === l.type)!;
          const spread = isSpread(l.type) ? `, length ${Number(l.length.toFixed(3))} m` : '';
          return [`Load ${i + 1}`, `${type.label}: ${l.magnitude} ${type.unit} at ${l.position} m${spread}`];
        }),
        ...summary,
        ['Note', material === 'rc' ? `Self-weight is only included if entered as a load. ${CONCRETE_NOTE}` : 'Self-weight is only included if entered as a load.'],
      ],
    });

    doc.addPage();
    DIAGRAMS.forEach((diagram, n) => {
      const values = result[diagram.key];
      const peak = Math.max(...values.map(Math.abs)) || 1;
      const mid = 45 + n * 85;
      const px = (i: number) => 14 + (182 * result.x_coords[i]) / span;
      const py = (i: number) => mid - (30 * values[i]) / peak;
      doc.text(`${diagram.title}, peak ${peak.toFixed(2)}`, 14, mid - 35);
      doc.setDrawColor(150);
      doc.line(14, mid, 196, mid);
      doc.setDrawColor(diagram.color);
      for (let i = 1; i < values.length; i++) doc.line(px(i - 1), py(i - 1), px(i), py(i));
    });

    doc.save('Haya_beam_analysis.pdf');
  };

  return (
    <div className="mx-auto grid max-w-6xl grid-cols-1 gap-6 lg:grid-cols-[360px_1fr]">
      <div className={`${CARD} space-y-5 self-start`}>
        <div className="grid grid-cols-3 gap-1 rounded-full border border-slate-800 bg-slate-950 p-1">
          {MATERIALS.map((m) => (
            <button
              key={m.id}
              type="button"
              aria-pressed={material === m.id}
              onClick={() => setMaterial(m.id)}
              className={`rounded-full py-1.5 text-sm font-semibold transition-colors duration-300 ${
                material === m.id ? 'bg-sky-500 text-slate-950' : 'text-slate-400 hover:text-white'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <NumberField label="Span (m)" value={span} onChange={setSpan} />
          <label className="block text-xs text-slate-400">
            Support
            <select value={support} onChange={(e) => setSupport(e.target.value as Support)} className={`${FIELD} mt-1`}>
              {SUPPORTS.map((s) => (
                <option key={s.id} value={s.id}>{s.label}</option>
              ))}
            </select>
          </label>
          {material === 'steel' ? (
            <NumberField label="Section Ix (cm⁴)" value={ix} onChange={setIx} />
          ) : (
            <>
              <NumberField label="Width (mm)" value={width} onChange={setWidth} />
              <NumberField label="Depth (mm)" value={depth} onChange={setDepth} />
              {material === 'rc' ? (
                <NumberField key="fc" label="Concrete strength (MPa)" value={fc} onChange={setFc} />
              ) : (
                <NumberField key="e" label="Timber E (MPa)" value={eTimber} onChange={setETimber} />
              )}
            </>
          )}
        </div>

        <div className="space-y-3 border-t border-slate-800 pt-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white">Loads</h3>
            <button type="button" onClick={addLoad} className="text-sm font-semibold text-sky-400 hover:text-sky-300">
              Add load
            </button>
          </div>

          {loads.map((load) => {
            const spread = isSpread(load.type);
            return (
              <div key={load.id} className="space-y-2 rounded-xl border border-slate-800 p-3">
                <div className="flex gap-2">
                  <select
                    aria-label="Load type"
                    value={load.type}
                    onChange={(e) => {
                      const type = e.target.value as LoadType;
                      updateLoad(load.id, { type, toEnd: isSpread(type) && (load.toEnd || !(load.length > 0)) });
                    }}
                    className={FIELD}
                  >
                    {LOAD_TYPES.map((t) => (
                      <option key={t.id} value={t.id}>{t.label}</option>
                    ))}
                  </select>
                  {loads.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setLoads(loads.filter((l) => l.id !== load.id))}
                      className="text-xs text-slate-500 hover:text-red-400"
                    >
                      Remove
                    </button>
                  )}
                </div>
                <div className={`grid gap-2 ${spread && !load.toEnd ? 'grid-cols-3' : 'grid-cols-2'}`}>
                  <NumberField
                    label={LOAD_TYPES.find((t) => t.id === load.type)!.unit}
                    value={load.magnitude}
                    onChange={(magnitude) => updateLoad(load.id, { magnitude })}
                  />
                  <NumberField
                    label={spread ? 'Start (m)' : 'At (m)'}
                    value={load.position}
                    onChange={(position) => updateLoad(load.id, { position })}
                  />
                  {spread && !load.toEnd && (
                    <NumberField
                      label="Length (m)"
                      value={load.length}
                      onChange={(length) => updateLoad(load.id, { length })}
                    />
                  )}
                </div>
                {spread && (
                  <label className="flex items-center gap-2 text-xs text-slate-400">
                    <input
                      type="checkbox"
                      checked={load.toEnd}
                      onChange={(e) =>
                        updateLoad(load.id, {
                          toEnd: e.target.checked,
                          length: Math.max(0, span - load.position) || 0,
                        })
                      }
                    />
                    Runs to the end of the beam
                  </label>
                )}
              </div>
            );
          })}
        </div>

        <button
          type="button"
          onClick={analyze}
          disabled={loading || problem !== ''}
          className="w-full rounded-full bg-sky-500 py-3 font-bold text-slate-950 transition-colors hover:bg-sky-400 disabled:opacity-50"
        >
          {loading ? 'Analysing…' : 'Analyse beam'}
        </button>
        {(problem || error) && <p role="alert" className="text-sm text-red-400">{problem || error}</p>}
        <p className="text-xs text-slate-500">Add the beam’s own weight as a uniform load if you want it included.</p>
      </div>

      <div className="min-w-0 space-y-6">
        <div className={CARD}>
          <BeamView span={span} support={support} loads={effectiveLoads} />
          <p className="mt-2 text-center text-xs text-slate-500">Drag to rotate, scroll to zoom</p>
        </div>

        {result && (
          <div className="page-in space-y-6">
            <div className="flex flex-wrap justify-center gap-3">
              {summary.map(([label, value]) => (
                <div key={label} className="min-w-36 rounded-xl border border-slate-800 bg-slate-900/70 px-4 py-3 text-center">
                  <p className="text-xs text-slate-400">{label}</p>
                  <p className="mt-1 text-lg font-extrabold text-white">{value}</p>
                </div>
              ))}
            </div>
            {material === 'rc' && <p className="text-center text-xs text-amber-300">{CONCRETE_NOTE}</p>}

            {DIAGRAMS.map((diagram) => (
              <div key={diagram.key} className={CARD}>
                <h3 className="mb-3 text-center text-sm font-bold text-white">{diagram.title}</h3>
                <div className="h-44">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={result.x_coords.map((x, i) => ({ x, value: result[diagram.key][i] }))}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                      <XAxis dataKey="x" type="number" domain={[0, span]} stroke="#64748b" fontSize={11} />
                      <YAxis stroke="#64748b" fontSize={11} />
                      <Tooltip contentStyle={{ backgroundColor: '#020617', borderColor: '#1e293b', fontSize: 12 }} />
                      <ReferenceLine y={0} stroke="#64748b" />
                      <Area dataKey="value" name={diagram.title} stroke={diagram.color} fill={diagram.color} fillOpacity={0.15} strokeWidth={2} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            ))}

            <div className="text-center">
              <button
                type="button"
                onClick={downloadPdf}
                className="rounded-full border border-sky-500 px-6 py-2.5 text-sm font-bold text-sky-400 transition-colors hover:bg-sky-500 hover:text-slate-950"
              >
                Download PDF
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}