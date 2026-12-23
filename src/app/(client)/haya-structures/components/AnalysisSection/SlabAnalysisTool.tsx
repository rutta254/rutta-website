'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const CODES = [
  { id: 'ACI318', label: 'ACI 318' },
  { id: 'EC2', label: 'Eurocode 2' },
  { id: 'BS8110', label: 'BS 8110' },
];
const SYSTEMS = [
  { id: 'flat_plate', label: 'Flat plate on columns' },
  { id: 'flat_slab', label: 'Flat slab with drop panels' },
  { id: 'two_way_solid', label: 'Two-way slab on beams' },
  { id: 'one_way_solid', label: 'One-way slab' },
];
const SUPPORTS = [
  { id: 'simply_supported', label: 'Simply supported' },
  { id: 'continuous', label: 'Continuous or fixed' },
  { id: 'cantilever', label: 'Cantilever' },
];

const START = {
  lx: 4, ly: 6, thickness: 180, cover: 25, fc: 30, fy: 420, dead_load: 1.5, live_load: 3,
  col_w: 400, col_h: 400, drop_panel_t: 50, bar_diam: 12, bar_spacing: 150, bar_diam_y: 10, bar_spacing_y: 200,
};
type Values = typeof START;

interface Result {
  system: string;
  wu: number;
  pass: boolean;
  notes: string[];
  checks: { name: string; unit: string; demand: number; capacity: number; ratio: number; pass: boolean }[];
}

const FIELD =
  'mt-1 w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-sky-400 focus:outline-none';
const CARD = 'rounded-2xl border border-slate-800 bg-slate-900/70 p-5';

function NumberField({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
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
        className={FIELD}
      />
    </label>
  );
}

function Select({ label, value, options, onChange }: { label: string; value: string; options: { id: string; label: string }[]; onChange: (v: string) => void }) {
  return (
    <label className="block text-xs text-slate-400">
      {label}
      <select value={value} onChange={(e) => onChange(e.target.value)} className={FIELD}>
        {options.map((o) => (
          <option key={o.id} value={o.id}>{o.label}</option>
        ))}
      </select>
    </label>
  );
}

// Illustrative bent shape and supports. The sag is not to scale.
function SlabView({ lx, ly, system, support }: { lx: number; ly: number; system: string; support: string }) {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount || !(lx > 0) || !(ly > 0)) return;
    const flat = system === 'flat_plate' || system === 'flat_slab';
    const size = Math.max(lx, ly);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x020617);
    const camera = new THREE.PerspectiveCamera(40, mount.clientWidth / mount.clientHeight, 0.1, 1000);
    camera.position.set(lx / 2 + size * 0.8, size * 0.9, ly / 2 + size * 1.3);

    const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    mount.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 0.9));
    const sun = new THREE.DirectionalLight(0xffffff, 1.2);
    sun.position.set(5, 10, 8);
    scene.add(sun);

    const surface = new THREE.PlaneGeometry(lx, ly, 30, 30);
    surface.rotateX(-Math.PI / 2);
    surface.translate(lx / 2, 0, ly / 2);
    const points = surface.attributes.position;
    const colors = new Float32Array(points.count * 3);

    for (let i = 0; i < points.count; i++) {
      const x = points.getX(i) / lx;
      const z = points.getZ(i) / ly;
      let w = Math.sin(Math.PI * x) * Math.sin(Math.PI * z);
      if (flat) w = (Math.sin(Math.PI * x) ** 2 + Math.sin(Math.PI * z) ** 2) / 2;
      else if (support === 'cantilever') w = x * x;
      else if (system === 'one_way_solid') w = Math.sin(Math.PI * x);
      points.setY(i, -w * size * 0.08);
      const color = new THREE.Color().setHSL((1 - w) * 0.66, 0.9, 0.5);
      colors.set([color.r, color.g, color.b], i * 3);
    }
    surface.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    surface.computeVertexNormals();
    scene.add(new THREE.Mesh(surface, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide })));

    const addBox = (w: number, h: number, d: number, x: number, y: number, z: number) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color: 0x475569 }));
      mesh.position.set(x, y, z);
      scene.add(mesh);
    };

    if (flat) {
      for (const x of [0, lx]) {
        for (const z of [0, ly]) {
          addBox(0.3, 1.5, 0.3, x, -0.77, z);
          if (system === 'flat_slab') addBox(1, 0.12, 1, x, -0.08, z);
        }
      }
    } else {
      addBox(0.25, 0.4, ly, 0, -0.22, ly / 2);
      if (support !== 'cantilever') addBox(0.25, 0.4, ly, lx, -0.22, ly / 2);
      if (system === 'two_way_solid' && support !== 'cantilever') {
        addBox(lx, 0.4, 0.25, lx / 2, -0.22, 0);
        addBox(lx, 0.4, 0.25, lx / 2, -0.22, ly);
      }
    }

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(lx / 2, -0.3, ly / 2);
    const render = () => renderer.render(scene, camera);
    controls.addEventListener('change', render);
    controls.update();
    render();

    const resize = new ResizeObserver(() => {
      if (!mount.clientWidth || !mount.clientHeight) return;
      camera.aspect = mount.clientWidth / mount.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(mount.clientWidth, mount.clientHeight);
      render();
    });
    resize.observe(mount);

    return () => {
      resize.disconnect();
      controls.dispose();
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          o.geometry.dispose();
          (o.material as THREE.Material).dispose();
        }
      });
      renderer.dispose();
      renderer.forceContextLoss();
      mount.removeChild(renderer.domElement);
    };
  }, [lx, ly, system, support]);

  return <div ref={mountRef} id="slab-view" className="h-72 w-full overflow-hidden rounded-xl" />;
}

export default function SlabAnalysisTool() {
  const [code, setCode] = useState('ACI318');
  const [system, setSystem] = useState('flat_plate');
  const [support, setSupport] = useState('simply_supported');
  const [v, setV] = useState<Values>(START);
  const [solved, setSolved] = useState<{ key: string; data: Result } | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const flat = system === 'flat_plate' || system === 'flat_slab';
  const key = JSON.stringify({ design_code: code, slab_system: system, support_condition: support, ...v });
  // Results are hidden as soon as any input changes
  const result = solved?.key === key ? solved.data : null;

  const field = (name: keyof Values, label: string) => (
    <NumberField label={label} value={v[name]} onChange={(n) => setV((old) => ({ ...old, [name]: n }))} />
  );

  const analyse = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/analyze/slab', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: key });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Analysis failed');
      setSolved({ key, data: json.data });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Analysis failed');
    } finally {
      setLoading(false);
    }
  };

  const downloadPdf = () => {
    if (!result) return;
    const doc = new jsPDF();
    doc.setFontSize(14);
    doc.text('Haya Structures: slab calculation', 14, 16);
    doc.setFontSize(9);
    doc.text(`${result.system}, ${CODES.find((c) => c.id === code)!.label}, ${new Date().toLocaleDateString()}`, 14, 22);

    autoTable(doc, {
      startY: 26,
      head: [['Input', 'Value']],
      body: [
        ['Spans Lx x Ly', `${v.lx} x ${v.ly} m`],
        ['Thickness, cover', `${v.thickness} mm, ${v.cover} mm`],
        ['Concrete, steel', `${v.fc} MPa, ${v.fy} MPa`],
        ['Added dead load, live load', `${v.dead_load}, ${v.live_load} kN/m2`],
        ['X bars, Y bars', `${v.bar_diam} @ ${v.bar_spacing}, ${v.bar_diam_y} @ ${v.bar_spacing_y} mm`],
        ...(flat ? [['Column', `${v.col_w} x ${v.col_h} mm`]] : []),
        ...(system === 'flat_slab' ? [['Drop panel extra', `${v.drop_panel_t} mm`]] : []),
        ['Design load', `${result.wu} kN/m2`],
      ],
    });
    autoTable(doc, {
      head: [['Check', 'Demand', 'Capacity or limit', 'Ratio', 'Result']],
      body: result.checks.map((c) => [
        c.name, `${c.demand} ${c.unit}`.replace('²', '2'), `${c.capacity} ${c.unit}`.replace('²', '2'), c.ratio, c.pass ? 'Pass' : 'Fail',
      ]),
    });
    autoTable(doc, { head: [['Notes']], body: result.notes.map((n) => [n]) });

    let y = (doc as any).lastAutoTable.finalY + 12;
    if (y > 250) {
      doc.addPage();
      y = 20;
    }
    doc.text('Checked by: ______________________', 14, y);
    doc.text('Signature and date: ______________________', 110, y);

    const canvas = document.querySelector<HTMLCanvasElement>('#slab-view canvas');
    if (canvas) {
      doc.addPage();
      doc.text('Illustrative shape, not to scale', 14, 16);
      doc.addImage(canvas.toDataURL('image/png'), 'PNG', 14, 20, 182, (182 * canvas.height) / canvas.width);
    }
    doc.save('Haya_slab_calculation.pdf');
  };

  return (
    <div className="mx-auto grid max-w-6xl grid-cols-1 gap-6 lg:grid-cols-[360px_1fr]">
      <div className={`${CARD} space-y-4 self-start`}>
        <Select label="Design code" value={code} options={CODES} onChange={setCode} />
        <Select label="Slab type" value={system} options={SYSTEMS} onChange={setSystem} />
        {!flat && <Select label="Support" value={support} options={SUPPORTS} onChange={setSupport} />}

        <div className="grid grid-cols-2 gap-3">
          {field('lx', 'Short span Lx (m)')}
          {field('ly', 'Long span Ly (m)')}
          {field('thickness', 'Thickness (mm)')}
          {field('cover', 'Cover (mm)')}
          {field('fc', code === 'BS8110' ? 'Cube strength fcu (MPa)' : 'Concrete strength (MPa)')}
          {field('fy', 'Steel strength (MPa)')}
          {field('dead_load', 'Added dead load (kN/m²)')}
          {field('live_load', 'Live load (kN/m²)')}
          {flat && field('col_w', 'Column along Lx (mm)')}
          {flat && field('col_h', 'Column along Ly (mm)')}
          {system === 'flat_slab' && field('drop_panel_t', 'Drop panel extra (mm)')}
        </div>

        <div className="grid grid-cols-2 gap-3 border-t border-slate-800 pt-4">
          {field('bar_diam', 'X bar size (mm)')}
          {field('bar_spacing', 'X spacing (mm)')}
          {field('bar_diam_y', 'Y bar size (mm)')}
          {field('bar_spacing_y', 'Y spacing (mm)')}
        </div>

        <button
          type="button"
          onClick={analyse}
          disabled={loading}
          className="w-full rounded-full bg-sky-500 py-3 font-bold text-slate-950 transition-colors hover:bg-sky-400 disabled:opacity-50"
        >
          {loading ? 'Analysing…' : 'Analyse slab'}
        </button>
        {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
      </div>

      <div className="min-w-0 space-y-6">
        <div className={CARD}>
          <SlabView lx={v.lx} ly={v.ly} system={system} support={flat ? 'continuous' : support} />
          <p className="mt-2 text-center text-xs text-slate-500">Illustrative shape, not to scale. Drag to rotate.</p>
        </div>

        {result && (
          <div className={`${CARD} page-in space-y-4`}>
            <p className={`text-center text-lg font-extrabold ${result.pass ? 'text-emerald-400' : 'text-red-400'}`}>
              {result.pass ? 'All checks pass' : 'Some checks fail'}
            </p>
            <p className="text-center text-xs text-slate-400">{result.system}, design load {result.wu} kN/m²</p>

            {result.checks.map((c) => (
              <div key={c.name}>
                <div className="flex justify-between gap-3 text-sm">
                  <span className="text-slate-200">{c.name}</span>
                  <span className={c.pass ? 'text-emerald-400' : 'text-red-400'}>
                    {c.demand} of {c.capacity} {c.unit}
                  </span>
                </div>
                <div className="mt-1 h-1.5 rounded-full bg-slate-800">
                  <div
                    className={`h-full rounded-full ${c.pass ? 'bg-emerald-400' : 'bg-red-400'}`}
                    style={{ width: `${Math.min(100, c.ratio * 100)}%` }}
                  />
                </div>
              </div>
            ))}

            <ul className="space-y-1 text-xs text-amber-300">
              {result.notes.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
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