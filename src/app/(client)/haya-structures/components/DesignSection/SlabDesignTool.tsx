'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { CODES, type Code } from '@/lib/structural/beamDesign';
import { designSlab, suggestThickness, type SlabInput, type SlabSupport, type SlabType } from '@/lib/structural/slabDesign';

const TYPES: { id: SlabType; label: string }[] = [
  { id: 'one_way', label: 'One-way' },
  { id: 'two_way', label: 'Two-way on beams' },
  { id: 'flat', label: 'Flat plate on columns' },
];
const SUPPORTS: { id: SlabSupport; label: string }[] = [
  { id: 'simple', label: 'Simply supported' },
  { id: 'fixed', label: 'Continuous or fixed' },
  { id: 'cantilever', label: 'Cantilever' },
];
const START: SlabInput = {
  code: 'EC2', type: 'two_way', support: 'simple', lx: 4, ly: 5, finishes: 1.5, live: 3,
  h: 170, cover: 25, fc: 30, fy: 500, bar: 12, colX: 400, colY: 400,
};
type NumberKey = Exclude<keyof SlabInput, 'code' | 'type' | 'support'>;
type Design = ReturnType<typeof designSlab>;

const CARD = 'rounded-2xl border border-slate-800 bg-slate-900/70 p-5';
const pill = (on: boolean) =>
  `rounded-full border px-4 py-2 text-sm font-semibold transition-all ${
    on ? 'border-sky-500 bg-sky-500 text-slate-950' : 'border-slate-800 bg-slate-950 text-slate-300 hover:border-sky-400'
  }`;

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
        className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
      />
    </label>
  );
}

// Closest spacing provided on a face in one direction
const spacingOf = (design: Design, face: 'top' | 'bottom', dir: 'x' | 'y') => {
  const set = design.steel.filter((s) => s.face === face && s.dir === dir).map((s) => s.spacing);
  return set.length ? Math.min(...set) : 0;
};

// Slab in 3D: red bottom bars, yellow top bars, supports in grey
function SlabModel({ input, design }: { input: SlabInput; design: Design }) {
  const mountRef = useRef<HTMLDivElement>(null);
  const key = JSON.stringify([input.type, design.support, input.lx, input.ly, input.h, input.cover, input.bar, input.colX, input.colY, design.steel.map((s) => s.spacing)]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    const X = input.lx;
    const Z = input.type === 'one_way' ? Math.max(3, input.lx) : input.ly;
    const h = input.h / 1000;
    const c = input.cover / 1000;
    const bar = input.bar / 1000;
    const size = Math.max(X, Z);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x020617);
    const camera = new THREE.PerspectiveCamera(35, mount.clientWidth / mount.clientHeight, 0.05, 500);
    camera.position.set(size * 0.9, size * 1.1, size * 1.3);
    const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    mount.appendChild(renderer.domElement);
    scene.add(new THREE.AmbientLight(0xffffff, 1.1));
    const sun = new THREE.DirectionalLight(0xffffff, 1.4);
    sun.position.set(3, 6, 5);
    scene.add(sun);

    const add = (w: number, t: number, d: number, x: number, y: number, z: number, color: number, opacity = 1) => {
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(w, t, d),
        new THREE.MeshStandardMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity === 1 })
      );
      mesh.position.set(x, y, z);
      scene.add(mesh);
    };

    add(X, h, Z, 0, 0, 0, 0x94a3b8, 0.18);

    // Bars are drawn a little thicker than real so that they can be seen
    const t = Math.max(bar, size / 350);
    (['bottom', 'top'] as const).forEach((face) => {
      const sign = face === 'top' ? 1 : -1;
      const y = sign * (h / 2 - c - bar / 2);
      const color = face === 'top' ? 0xfbbf24 : 0xf87171;
      const sx = spacingOf(design, face, 'x') / 1000;
      const sy = spacingOf(design, face, 'y') / 1000;
      // Top bars stop a quarter span from each support, except on cantilevers
      const short = face === 'top' && design.support !== 'cantilever';
      if (sx) {
        for (let z = -Z / 2 + c; z <= Z / 2 - c; z += sx) {
          if (short) [-1, 1].forEach((end) => add(X / 4, t, t, end * (X * 0.375), y, z, color));
          else add(X - 2 * c, t, t, 0, y, z, color);
        }
      }
      if (sy) {
        for (let x = -X / 2 + c; x <= X / 2 - c; x += sy) {
          const inner = y - sign * bar;
          if (short) [-1, 1].forEach((end) => add(t, t, Z / 4, x, inner, end * (Z * 0.375), color));
          else add(t, t, Z - 2 * c, x, inner, 0, color);
        }
      }
    });

    const below = -h / 2;
    if (input.type === 'flat') {
      for (const x of [-X / 2, X / 2]) for (const z of [-Z / 2, Z / 2]) add(input.colX / 1000, 1.4, input.colY / 1000, x, below - 0.7, z, 0x475569);
    } else {
      add(0.25, 0.35, Z, -X / 2, below - 0.175, 0, 0x475569);
      if (design.support !== 'cantilever') add(0.25, 0.35, Z, X / 2, below - 0.175, 0, 0x475569);
      if (input.type === 'two_way') [-Z / 2, Z / 2].forEach((z) => add(X, 0.35, 0.25, 0, below - 0.175, z, 0x475569));
    }

    const controls = new OrbitControls(camera, renderer.domElement);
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
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  return <div ref={mountRef} className="slab-model h-96 w-full overflow-hidden rounded-xl" />;
}

export default function SlabDesignTool() {
  const [input, setInput] = useState<SlabInput>(START);
  const [note, setNote] = useState('');
  const rootRef = useRef<HTMLDivElement>(null);

  // The design updates as you type
  let design: Design | null = null;
  let error = '';
  try {
    design = designSlab(input);
  } catch (err) {
    error = err instanceof Error ? err.message : 'Check the inputs';
  }

  const set = (name: keyof SlabInput, value: unknown) => {
    setNote('');
    setInput((old) => ({ ...old, [name]: value }));
  };
  const field = (name: NumberKey, label: string) => <NumberField label={label} value={input[name]} onChange={(n) => set(name, n)} />;
  const works = design !== null && design.problems.length === 0;
  const thin = design !== null && input.h < design.minThickness;

  const suggest = () => {
    const h = suggestThickness(input);
    if (h) setInput((old) => ({ ...old, h }));
    setNote(h ? `Thickness set to ${h} mm.` : 'No thickness up to 500 mm works. Change the spans, bars or columns.');
  };

  const downloadPdf = () => {
    if (!design) return;
    const doc = new jsPDF();
    doc.setFontSize(14);
    doc.text('Haya Structures: slab design', 14, 16);
    doc.setFontSize(9);
    doc.text(`${CODES[input.code].name}, ${TYPES.find((t) => t.id === input.type)!.label}, ${new Date().toLocaleDateString()}`, 14, 22);
    autoTable(doc, {
      startY: 26,
      head: [['Input', 'Value']],
      body: [
        ['Spans', input.type === 'one_way' ? `${input.lx} m` : `${input.lx} x ${input.ly} m`],
        ['Thickness, cover', `${input.h} mm, ${input.cover} mm`],
        ['Finishes (excluding self-weight), live', `${input.finishes}, ${input.live} kN/m2`],
        ['Concrete, steel', `${input.fc}, ${input.fy} MPa`],
        ['Factored load', `${design.w.toFixed(2)} kN/m2`],
      ],
    });
    autoTable(doc, {
      head: [['Bars', 'Provide', 'Moment kNm/m']],
      body: design.steel.map((s) => [s.where, `${input.bar} mm at ${s.spacing} mm`, s.moment.toFixed(1)]),
    });
    const notes = [...design.problems, ...(thin ? ['Thickness is below the span guide: check deflection.'] : [])];
    autoTable(doc, { head: [['Result']], body: notes.length ? notes.map((n) => [n]) : [['Strength checks pass']] });

    let y = (doc as any).lastAutoTable.finalY + 8;
    const canvas = rootRef.current?.querySelector<HTMLCanvasElement>('.slab-model canvas');
    if (canvas) {
      const height = (160 * canvas.height) / canvas.width;
      if (y + height > 265) {
        doc.addPage();
        y = 16;
      }
      doc.addImage(canvas.toDataURL('image/png'), 'PNG', 25, y, 160, height);
      y += height + 10;
    }
    doc.text('Checked by: ______________________', 14, y);
    doc.text('Signature and date: ______________________', 110, y);
    doc.save('Haya_slab_design.pdf');
  };

  // Plan drawing sizes, to scale
  const planH = input.type === 'one_way' ? Math.max(3, input.lx) : input.ly;
  const scale = 300 / Math.max(input.lx || 1, planH || 1);
  const [pw, ph] = [input.lx * scale, planH * scale];

  return (
    <div ref={rootRef} className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap justify-center gap-2">
        {(Object.keys(CODES) as Code[]).map((id) => (
          <button key={id} type="button" aria-pressed={input.code === id} onClick={() => set('code', id)} className={pill(input.code === id)}>
            {CODES[id].name}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[340px_1fr]">
        <div className={`${CARD} space-y-5 self-start`}>
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-white">1. Slab and spans</h3>
            <div className="flex flex-wrap gap-2">
              {TYPES.map((t) => (
                <button key={t.id} type="button" onClick={() => set('type', t.id)} className={pill(input.type === t.id)}>
                  {t.label}
                </button>
              ))}
            </div>
            {input.type !== 'flat' && (
              <div className="flex flex-wrap gap-2">
                {SUPPORTS.filter((s) => input.type === 'one_way' || s.id !== 'cantilever').map((s) => (
                  <button key={s.id} type="button" onClick={() => set('support', s.id)} className={pill(design?.support === s.id)}>
                    {s.label}
                  </button>
                ))}
              </div>
            )}
            <div className="grid grid-cols-2 gap-2">
              {field('lx', input.type === 'one_way' ? 'Span (m)' : 'Short span Lx (m)')}
              {input.type !== 'one_way' && field('ly', 'Long span Ly (m)')}
              {input.type === 'flat' && field('colX', 'Column along X (mm)')}
              {input.type === 'flat' && field('colY', 'Column along Y (mm)')}
            </div>
          </div>

          <div className="space-y-3 border-t border-slate-800 pt-4">
            <h3 className="text-sm font-bold text-white">2. Loads and thickness</h3>
            <div className="grid grid-cols-2 gap-2">
              {field('finishes', 'Finishes (kN/m²)')}
              {field('live', 'Live load (kN/m²)')}
              {field('h', 'Thickness (mm)')}
              {field('cover', 'Cover (mm)')}
            </div>
            <button type="button" onClick={suggest} className="w-full rounded-full border border-sky-500 py-2 text-sm font-bold text-sky-400 hover:bg-sky-500 hover:text-slate-950">
              Suggest a thickness
            </button>
            {note && <p className="text-xs text-slate-300">{note}</p>}
          </div>

          <div className="space-y-3 border-t border-slate-800 pt-4">
            <h3 className="text-sm font-bold text-white">3. Materials</h3>
            <div className="grid grid-cols-3 gap-2">
              {field('fc', CODES[input.code].cube ? 'Cube (MPa)' : 'Cylinder (MPa)')}
              {field('fy', 'Steel (MPa)')}
              {field('bar', 'Bar (mm)')}
            </div>
          </div>
        </div>

        <div className="min-w-0 space-y-6">
          {error && <p role="alert" className={`${CARD} text-sm text-red-400`}>{error}</p>}
          {design && (
            <>
              <div className={CARD}>
                <SlabModel input={input} design={design} />
                <p className="mt-2 text-center text-xs text-slate-500">Red: bottom bars. Yellow: top bars. Schematic. Drag to rotate.</p>
              </div>

              <div className={`${CARD} grid grid-cols-1 items-center gap-4 md:grid-cols-2`}>
                <svg viewBox="-40 -40 380 380" className="w-full" role="img" aria-label="Slab plan">
                  <rect x={(300 - pw) / 2} y={(300 - ph) / 2} width={pw} height={ph} fill="#1e293b" stroke="#94a3b8" />
                  {input.type === 'flat' &&
                    [0, 1].flatMap((a) =>
                      [0, 1].map((b) => <rect key={`${a}${b}`} x={(300 - pw) / 2 + a * pw - 7} y={(300 - ph) / 2 + b * ph - 7} width="14" height="14" fill="#38bdf8" />)
                    )}
                  <path d={`M${150 - pw * 0.35} 150 h${pw * 0.7}`} stroke="#f87171" strokeWidth="3" />
                  <path d={`M150 ${150 - ph * 0.35} v${ph * 0.7}`} stroke="#fbbf24" strokeWidth="3" />
                  <text x="150" y={(300 - ph) / 2 - 12} fill="#e2e8f0" fontSize="14" textAnchor="middle">
                    X: {input.lx} m
                  </text>
                  <text x="150" y={(300 + ph) / 2 + 24} fill="#94a3b8" fontSize="13" textAnchor="middle">
                    {input.type === 'one_way' ? 'Spans along X only' : `Y: ${input.ly} m`}
                  </text>
                </svg>

                <div className="space-y-3">
                  <p className={`text-center text-lg font-extrabold ${works ? 'text-emerald-400' : 'text-red-400'}`}>
                    {works ? 'Strength checks pass' : 'Change the slab'}
                  </p>
                  {design.problems.map((p) => (
                    <p key={p} className="text-sm text-red-400">{p}</p>
                  ))}
                  {thin && (
                    <p className="text-sm text-amber-300">Below the span guide of {Math.ceil(design.minThickness)} mm. Check deflection.</p>
                  )}
                  {design.checks.map((c) => (
                    <div key={c.name} className="flex justify-between text-sm">
                      <span className="text-slate-400">{c.name}</span>
                      <span className={c.demand <= c.limit ? 'text-emerald-400' : 'text-red-400'}>
                        {c.demand.toFixed(0)} of {c.limit.toFixed(0)} {c.unit}
                      </span>
                    </div>
                  ))}
                  <p className="text-center text-xs text-slate-500">
                    {design.concrete.toFixed(2)} m³ concrete, about {design.steelKg.toFixed(0)} kg steel
                    {input.type === 'one_way' ? ' per metre width' : ' per panel'}
                  </p>
                </div>
              </div>

              <div className={`${CARD} space-y-2`}>
                <h3 className="text-center text-sm font-bold text-white">Bars to provide</h3>
                {design.steel.map((s) => (
                  <div key={s.where} className="flex flex-wrap justify-between gap-2 border-b border-slate-800 pb-2 text-sm">
                    <span className="text-slate-400">{s.where}</span>
                    <span className="font-bold text-white">
                      {input.bar} mm at {s.spacing} mm
                    </span>
                  </div>
                ))}
                <p className="text-xs text-slate-500">
                  Cracking, openings and bar curtailment are not designed.
                  {input.type === 'flat' && ' Interior panel only: edge and corner columns need their own check.'}
                  {input.support === 'fixed' && input.type !== 'flat' && ' End spans of continuous slabs carry more than shown.'}
                </p>
                <div className="pt-2 text-center">
                  <button type="button" onClick={downloadPdf} className="rounded-full bg-sky-500 px-6 py-2.5 text-sm font-bold text-slate-950 hover:bg-sky-400">
                    Download PDF
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}