'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { ResponsiveContainer, ScatterChart, Scatter, XAxis, YAxis, ZAxis, CartesianGrid, Tooltip } from 'recharts';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { CODES, type Code } from '@/lib/structural/beamDesign';
import { designColumn, suggestSize, type ColumnInput } from '@/lib/structural/columnDesign';

const START: ColumnInput = {
  code: 'EC2', shape: 'rectangular', b: 350, h: 350, length: 3, k: 1, cover: 35, fc: 30, fy: 500, bar: 16,
  Pd: 700, Pl: 350, Mxd: 30, Mxl: 20, Myd: 15, Myl: 10,
};
type NumberKey = Exclude<keyof ColumnInput, 'code' | 'shape'>;
type Design = ReturnType<typeof designColumn>;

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

function Cage({ input, design }: { input: ColumnInput; design: Design }) {
  const mountRef = useRef<HTMLDivElement>(null);
  const key = JSON.stringify([input.shape, input.b, input.h, input.length, input.cover, input.bar, design.nx, design.ny, design.tie, design.tieSpacing]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount || input.length > 20) return;
    const circle = input.shape === 'circular';
    const w = input.b / 1000;
    const d = circle ? w : input.h / 1000;
    const L = input.length;
    const c = input.cover / 1000;
    const tie = design.tie / 1000;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x020617);
    const camera = new THREE.PerspectiveCamera(35, mount.clientWidth / mount.clientHeight, 0.05, 500);
    camera.position.set(L * 0.8, L * 0.5, L * 1.6);
    const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    mount.appendChild(renderer.domElement);
    scene.add(new THREE.AmbientLight(0xffffff, 1.1));
    const sun = new THREE.DirectionalLight(0xffffff, 1.4);
    sun.position.set(3, 6, 5);
    scene.add(sun);

    const add = (geometry: THREE.BufferGeometry, color: number, x: number, y: number, z: number, opacity = 1) => {
      const mesh = new THREE.Mesh(
        geometry,
        new THREE.MeshStandardMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity === 1 })
      );
      mesh.position.set(x, y, z);
      scene.add(mesh);
      return mesh;
    };

    add(circle ? new THREE.CylinderGeometry(w / 2, w / 2, L, 40) : new THREE.BoxGeometry(w, L, d), 0x94a3b8, 0, 0, 0, 0.18);
    design.bars.forEach((bar) =>
      add(new THREE.CylinderGeometry(input.bar / 2000, input.bar / 2000, L, 10), 0xf87171, bar.x / 1000, 0, bar.y / 1000)
    );
    for (let y = -L / 2 + 0.05; y <= L / 2 - 0.02; y += design.tieSpacing / 1000) {
      if (circle) {
        add(new THREE.TorusGeometry(w / 2 - c - tie / 2, tie / 2, 6, 40), 0x38bdf8, 0, y, 0).rotation.x = Math.PI / 2;
      } else {
        const x = w / 2 - c - tie / 2;
        const z = d / 2 - c - tie / 2;
        [-z, z].forEach((at) => add(new THREE.BoxGeometry(2 * x, tie, tie), 0x38bdf8, 0, y, at));
        [-x, x].forEach((at) => add(new THREE.BoxGeometry(tie, tie, 2 * z), 0x38bdf8, at, y, 0));
      }
    }
    add(new THREE.BoxGeometry(w * 2.4, 0.2, d * 2.4), 0x475569, 0, -L / 2 - 0.1, 0);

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

  return <div ref={mountRef} className="column-cage h-96 w-full overflow-hidden rounded-xl" />;
}

function Section({ input, design }: { input: ColumnInput; design: Design }) {
  const circle = input.shape === 'circular';
  const w = input.b;
  const h = circle ? input.b : input.h;
  const size = Math.max(w, h);
  const pad = size * 0.18;
  const inset = input.cover + design.tie / 2;
  return (
    <svg viewBox={`${-w / 2 - pad} ${-h / 2 - pad} ${w + 2 * pad} ${h + 2 * pad}`} className="h-72 w-full" role="img" aria-label="Column cross-section">
      {circle ? (
        <>
          <circle r={w / 2} fill="#334155" stroke="#94a3b8" strokeWidth={size / 150} />
          <circle r={w / 2 - inset} fill="none" stroke="#38bdf8" strokeWidth={design.tie} />
        </>
      ) : (
        <>
          <rect x={-w / 2} y={-h / 2} width={w} height={h} fill="#334155" stroke="#94a3b8" strokeWidth={size / 150} />
          <rect x={-w / 2 + inset} y={-h / 2 + inset} width={w - 2 * inset} height={h - 2 * inset} rx={design.tie * 2} fill="none" stroke="#38bdf8" strokeWidth={design.tie} />
        </>
      )}
      {design.bars.map((bar, n) => (
        <circle key={n} cx={bar.x} cy={bar.y} r={input.bar / 2} fill="#f87171" />
      ))}
      <text x="0" y={h / 2 + pad * 0.75} fill="#e2e8f0" fontSize={size / 17} textAnchor="middle">
        {circle ? `${w} mm diameter` : `${w} × ${h} mm`}
      </text>
    </svg>
  );
}

export default function ColumnDesignTool() {
  const [input, setInput] = useState<ColumnInput>(START);
  const [note, setNote] = useState('');
  const rootRef = useRef<HTMLDivElement>(null);

  // The design updates as you type
  const { design, error } = useMemo(() => {
    try {
      return { design: designColumn(input), error: '' };
    } catch (err) {
      return { design: null, error: err instanceof Error ? err.message : 'Check the inputs' };
    }
  }, [input]);

  const circle = input.shape === 'circular';
  const works = design !== null && design.problems.length === 0;
  const set = (name: keyof ColumnInput, value: unknown) => {
    setNote('');
    setInput((old) => ({ ...old, [name]: value }));
  };
  const field = (name: NumberKey, label: string) => <NumberField label={label} value={input[name]} onChange={(n) => set(name, n)} />;

  const suggest = () => {
    const size = suggestSize(input);
    if (size) setInput((old) => ({ ...old, b: size, h: size }));
    setNote(size ? `Size set to ${size} mm.` : 'No size up to 1200 mm works with these inputs.');
  };

  const rows = design
    ? [
        ['Main bars', `${design.bars.length} no. ${input.bar} mm`, `${design.As.toFixed(0)} mm², ${design.percent.toFixed(2)}% (allowed ${design.minimum.toFixed(2)} to ${design.maximum}%)`],
        ['Ties', `${design.tie} mm at ${design.tieSpacing} mm`, `${design.tieCount} ties over the height`],
        ['Design loads', `P = ${design.P.toFixed(0)} kN`, circle ? `M = ${design.Mx.toFixed(1)} kNm` : `Mx = ${design.Mx.toFixed(1)} kNm, My = ${design.My.toFixed(1)} kNm`],
        ['Strength used', `${(design.ratio * 100).toFixed(0)}%`, circle ? `Moment capacity ${design.MRx.toFixed(1)} kNm` : `Capacity Mx ${design.MRx.toFixed(1)}, My ${design.MRy.toFixed(1)} kNm`],
        ['Quantities', `${design.concrete.toFixed(2)} m³ concrete`, `about ${design.steelKg.toFixed(0)} kg steel`],
      ]
    : [];

  const downloadPdf = () => {
    if (!design) return;
    const doc = new jsPDF();
    doc.setFontSize(14);
    doc.text('Haya Structures: column design', 14, 16);
    doc.setFontSize(9);
    doc.text(`${CODES[input.code].name}, ${new Date().toLocaleDateString()}`, 14, 22);
    autoTable(doc, {
      startY: 26,
      head: [['Input', 'Value']],
      body: [
        ['Section', circle ? `${input.b} mm diameter` : `${input.b} x ${input.h} mm`],
        ['Length, effective length factor', `${input.length} m, ${input.k}`],
        ['Concrete, steel, cover', `${input.fc} MPa, ${input.fy} MPa, ${input.cover} mm`],
        ['Axial load dead, live', `${input.Pd}, ${input.Pl} kN`],
        ['Mx dead, live', `${input.Mxd}, ${input.Mxl} kNm`],
        ['My dead, live', `${input.Myd}, ${input.Myl} kNm`],
      ],
    });
    autoTable(doc, { head: [['Item', 'Provide', 'Basis']], body: rows.map((r) => r.map((t) => t.replace(/²/g, '2').replace(/³/g, '3'))) });
    autoTable(doc, {
      head: [['Result']],
      body: design.problems.length ? design.problems.map((p) => [p]) : [['Strength and steel limit checks pass']],
    });
    const canvas = rootRef.current?.querySelector<HTMLCanvasElement>('.column-cage canvas');
    let y = (doc as any).lastAutoTable.finalY + 8;
    if (canvas) {
      const width = 120;
      const height = (width * canvas.height) / canvas.width;
      if (y + height > 265) {
        doc.addPage();
        y = 16;
      }
      doc.addImage(canvas.toDataURL('image/png'), 'PNG', 45, y, width, height);
      y += height + 10;
    }
    doc.text('Checked by: ______________________', 14, y);
    doc.text('Signature and date: ______________________', 110, y);
    doc.save('Haya_column_design.pdf');
  };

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
            <h3 className="text-sm font-bold text-white">1. Loads (unfactored)</h3>
            <div className="grid grid-cols-2 gap-2">
              {field('Pd', 'Axial dead (kN)')}
              {field('Pl', 'Axial live (kN)')}
              {field('Mxd', 'Mx dead (kNm)')}
              {field('Mxl', 'Mx live (kNm)')}
              {field('Myd', 'My dead (kNm)')}
              {field('Myl', 'My live (kNm)')}
            </div>
          </div>

          <div className="space-y-3 border-t border-slate-800 pt-4">
            <h3 className="text-sm font-bold text-white">2. Column</h3>
            <div className="flex gap-2">
              {(['rectangular', 'circular'] as const).map((shape) => (
                <button key={shape} type="button" onClick={() => set('shape', shape)} className={pill(input.shape === shape)}>
                  {shape === 'circular' ? 'Circular' : 'Rectangular'}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2">
              {field('b', circle ? 'Diameter (mm)' : 'Width (mm)')}
              {!circle && field('h', 'Depth (mm)')}
              {field('length', 'Height (m)')}
              {field('k', 'Effective length factor')}
              {field('cover', 'Cover (mm)')}
            </div>
            <button type="button" onClick={suggest} className="w-full rounded-full border border-sky-500 py-2 text-sm font-bold text-sky-400 hover:bg-sky-500 hover:text-slate-950">
              Suggest a size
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
            <p className="text-xs text-slate-500">The number of bars and the ties are chosen for you.</p>
          </div>
        </div>

        <div className="min-w-0 space-y-6">
          {error && <p role="alert" className={`${CARD} text-sm text-red-400`}>{error}</p>}
          {design && (
            <>
              <div className={`${CARD} grid grid-cols-1 gap-4 md:grid-cols-2`}>
                <Cage input={input} design={design} />
                <div className="flex items-center">
                  <Section input={input} design={design} />
                </div>
              </div>

              <div className={`${CARD} space-y-3`}>
                <p className={`text-center text-lg font-extrabold ${works ? 'text-emerald-400' : 'text-red-400'}`}>
                  {works ? 'Design works' : 'Change the column'}
                </p>
                {design.problems.map((p) => (
                  <p key={p} className="text-sm text-red-400">{p}</p>
                ))}
                {design.slender && <p className="text-sm text-amber-300">Slender column: an approximate extra moment has been added.</p>}
                {works &&
                  rows.map(([item, provide, basis]) => (
                    <div key={item} className="flex flex-wrap justify-between gap-2 border-b border-slate-800 pb-2 text-sm">
                      <span className="text-slate-400">{item}</span>
                      <span className="font-bold text-white">{provide}</span>
                      <span className="w-full text-xs text-slate-500">{basis}</span>
                    </div>
                  ))}
                <p className="text-xs text-slate-500">Shear, laps, joint detailing and cross-ties for inner bars are not designed.</p>
                <div className="text-center">
                  <button type="button" onClick={downloadPdf} className="rounded-full bg-sky-500 px-6 py-2.5 text-sm font-bold text-slate-950 hover:bg-sky-400">
                    Download PDF
                  </button>
                </div>
              </div>

              <div className={CARD}>
                <h3 className="mb-3 text-center text-sm font-bold text-white">
                  Capacity curve about X (red dot is your load)
                </h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <ScatterChart>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                      <XAxis dataKey="M" type="number" unit=" kNm" stroke="#64748b" fontSize={11} />
                      <YAxis dataKey="P" type="number" unit=" kN" stroke="#64748b" fontSize={11} width={70} />
                      <ZAxis range={[70, 70]} />
                      <Tooltip contentStyle={{ backgroundColor: '#020617', borderColor: '#1e293b', fontSize: 12 }} />
                      <Scatter name="Capacity" data={design.curve} line fill="#38bdf8" shape={() => <g />} />
                      <Scatter name="Your load" data={[{ M: design.Mx, P: design.P }]} fill="#f87171" />
                    </ScatterChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}