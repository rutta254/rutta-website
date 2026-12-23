'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { ResponsiveContainer, ScatterChart, Scatter, XAxis, YAxis, ZAxis, CartesianGrid, Tooltip, Legend } from 'recharts';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { analyseColumn, barPositions, plates, type Code, type ColumnInput, type Shape } from '@/lib/structural/columnSection';

const CODES = [
  { id: 'ACI318', label: 'ACI 318' },
  { id: 'EC2', label: 'Eurocode 2' },
  { id: 'BS8110', label: 'BS 8110' },
];
const SHAPES = [
  { id: 'rectangular', label: 'Rectangular concrete' },
  { id: 'circular', label: 'Circular concrete' },
  { id: 'encased_i', label: 'Encased I or H steel section' },
  { id: 'encased_t', label: 'Encased T steel section' },
];
const NOTES = [
  'Short columns only: second-order (slender) moments are not calculated.',
  'Shear counts the concrete only, not the ties. Tie spacing and detailing are not checked.',
  'Biaxial bending uses a simplified interaction formula.',
];

const START: ColumnInput = {
  code: 'ACI318', shape: 'encased_i', b: 500, h: 500, length: 3, k: 1, cover: 40, fc: 35, fy: 460, fys: 355,
  barDiam: 20, tieDiam: 10, nx: 3, ny: 3, nCircle: 8, ds: 300, bf: 200, tw: 10, tf: 15, Pu: 1800, Mux: 150, Muy: 80, Vu: 120,
};
type NumberKey = Exclude<keyof ColumnInput, 'code' | 'shape'>;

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

// Cross-section drawn to scale, in millimetres
function SectionDrawing({ input }: { input: ColumnInput }) {
  const circle = input.shape === 'circular';
  const w = input.b;
  const h = circle ? input.b : input.h;
  const count = circle ? input.nCircle : input.nx + input.ny;
  if (!(w > 0 && h > 0 && count > 0 && count <= 100)) return null;
  const pad = Math.max(w, h) * 0.06;

  return (
    <svg viewBox={`${-w / 2 - pad} ${-h / 2 - pad} ${w + 2 * pad} ${h + 2 * pad}`} className="h-64 w-full">
      {circle ? (
        <circle r={w / 2} fill="#334155" stroke="#94a3b8" strokeWidth={w / 150} />
      ) : (
        <rect x={-w / 2} y={-h / 2} width={w} height={h} fill="#334155" stroke="#94a3b8" strokeWidth={w / 150} />
      )}
      {plates(input).map((p, i) => (
        <rect key={i} x={p.x} y={p.y} width={p.w} height={p.h} fill="#38bdf8" />
      ))}
      {barPositions(input).map((bar, i) => (
        <circle key={i} cx={bar.x} cy={bar.y} r={input.barDiam / 2} fill="#f87171" />
      ))}
    </svg>
  );
}

function ColumnView({ input }: { input: ColumnInput }) {
  const mountRef = useRef<HTMLDivElement>(null);
  const key = JSON.stringify([input.shape, input.b, input.h, input.length, input.cover, input.barDiam, input.tieDiam, input.nx, input.ny, input.nCircle, input.ds, input.bf, input.tw, input.tf]);

  useEffect(() => {
    const mount = mountRef.current;
    const circle = input.shape === 'circular';
    const w = input.b / 1000;
    const d = circle ? w : input.h / 1000;
    const L = input.length;
    const count = circle ? input.nCircle : input.nx + input.ny;
    if (!mount || !(w > 0 && d > 0 && L > 0 && count > 0 && count <= 100)) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x020617);
    const camera = new THREE.PerspectiveCamera(40, mount.clientWidth / mount.clientHeight, 0.1, 1000);
    camera.position.set(L * 0.8, L * 0.9, L * 1.3);

    const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    mount.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 0.9));
    const sun = new THREE.DirectionalLight(0xffffff, 1.2);
    sun.position.set(5, 10, 8);
    scene.add(sun);

    const add = (geometry: THREE.BufferGeometry, color: number, x: number, z: number, opacity = 1) => {
      const mesh = new THREE.Mesh(
        geometry,
        new THREE.MeshStandardMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity === 1 })
      );
      mesh.position.set(x, L / 2, z);
      scene.add(mesh);
    };

    add(circle ? new THREE.CylinderGeometry(w / 2, w / 2, L, 32) : new THREE.BoxGeometry(w, L, d), 0x94a3b8, 0, 0, 0.35);
    barPositions(input).forEach((bar) =>
      add(new THREE.CylinderGeometry(input.barDiam / 2000, input.barDiam / 2000, L, 10), 0xf87171, bar.x / 1000, bar.y / 1000)
    );
    plates(input).forEach((p) =>
      add(new THREE.BoxGeometry(p.w / 1000, L, p.h / 1000), 0x38bdf8, (p.x + p.w / 2) / 1000, (p.y + p.h / 2) / 1000)
    );

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, L / 2, 0);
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
    // Rebuild only when the geometry changes, not the loads
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  return <div ref={mountRef} id="column-view" className="h-64 w-full overflow-hidden rounded-xl" />;
}

export default function ColumnAnalysisTool() {
  const [input, setInput] = useState<ColumnInput>(START);
  const [solved, setSolved] = useState<{ key: string; data: ReturnType<typeof analyseColumn> } | null>(null);
  const [error, setError] = useState('');

  const key = JSON.stringify(input);
  // Results are hidden as soon as any input changes
  const result = solved?.key === key ? solved.data : null;
  const circle = input.shape === 'circular';
  const encased = input.shape.startsWith('encased');

  const field = (name: NumberKey, label: string) => (
    <NumberField label={label} value={input[name]} onChange={(n) => setInput((old) => ({ ...old, [name]: n }))} />
  );
  const select = (label: string, name: 'code' | 'shape', options: { id: string; label: string }[]) => (
    <label className="block text-xs text-slate-400">
      {label}
      <select
        value={input[name]}
        onChange={(e) => setInput({ ...input, [name]: e.target.value as Code & Shape })}
        className={FIELD}
      >
        {options.map((o) => (
          <option key={o.id} value={o.id}>{o.label}</option>
        ))}
      </select>
    </label>
  );

  const analyse = () => {
    try {
      setSolved({ key, data: analyseColumn(input) });
      setError('');
    } catch (err) {
      setSolved(null);
      setError(err instanceof Error ? err.message : 'Analysis failed');
    }
  };

  const downloadPdf = () => {
    if (!result) return;
    const doc = new jsPDF();
    doc.setFontSize(14);
    doc.text('Haya Structures: column calculation', 14, 16);
    doc.setFontSize(9);
    doc.text(
      `${CODES.find((c) => c.id === input.code)!.label}, ${SHAPES.find((s) => s.id === input.shape)!.label}, ${new Date().toLocaleDateString()}`,
      14, 22
    );

    autoTable(doc, {
      startY: 26,
      head: [['Input', 'Value']],
      body: [
        ['Section', circle ? `${input.b} mm diameter` : `${input.b} x ${input.h} mm`],
        ['Length, effective length factor', `${input.length} m, ${input.k}`],
        ['Concrete, bar strength', `${input.fc} MPa, ${input.fy} MPa`],
        ['Bars', `${barPositions(input).length} no. ${input.barDiam} mm, ties ${input.tieDiam} mm, cover ${input.cover} mm`],
        ...(encased
          ? [['Steel profile', `${input.ds} x ${input.bf}, web ${input.tw}, flange ${input.tf} mm, ${input.fys} MPa`]]
          : []),
        ['Loads', `Pu ${input.Pu} kN, Mux ${input.Mux} kNm, Muy ${input.Muy} kNm, Vu ${input.Vu} kN`],
      ],
    });
    autoTable(doc, {
      head: [['Check', 'Value', 'Limit', 'Result']],
      body: result.checks.map((c) => [c.name, `${c.demand} ${c.unit}`, `${c.limit} ${c.unit}`, c.pass ? 'Pass' : 'Fail']),
    });
    autoTable(doc, { head: [['Notes']], body: NOTES.map((n) => [n]) });

    let y = (doc as any).lastAutoTable.finalY + 12;
    if (y > 250) {
      doc.addPage();
      y = 20;
    }
    doc.text('Checked by: ______________________', 14, y);
    doc.text('Signature and date: ______________________', 110, y);

    // Page 2: 3D view and interaction curves
    doc.addPage();
    const canvas = document.querySelector<HTMLCanvasElement>('#column-view canvas');
    if (canvas) doc.addImage(canvas.toDataURL('image/png'), 'PNG', 14, 14, 182, (182 * canvas.height) / canvas.width);

    const all = [...result.curveX, ...result.curveY, result.applied.x, result.applied.y];
    const maxM = Math.max(...all.map((p) => p.M)) || 1;
    const maxP = Math.max(...all.map((p) => p.P)) || 1;
    const minP = Math.min(...all.map((p) => p.P));
    const px = (m: number) => 24 + (160 * m) / maxM;
    const py = (p: number) => 270 - (110 * (p - minP)) / (maxP - minP);
    doc.setDrawColor(150);
    doc.line(24, py(0), 184, py(0));
    doc.line(24, 160, 24, 270);
    doc.text(`Axial load (kN), up to ${maxP.toFixed(0)}`, 24, 156);
    doc.text(`Moment (kNm), up to ${maxM.toFixed(0)}`, 140, 278);
    [
      { curve: result.curveX, color: '#0284c7', point: result.applied.x, name: 'X' },
      { curve: result.curveY, color: '#059669', point: result.applied.y, name: 'Y' },
    ].forEach(({ curve, color, point, name }) => {
      doc.setDrawColor(color);
      for (let i = 1; i < curve.length; i++) doc.line(px(curve[i - 1].M), py(curve[i - 1].P), px(curve[i].M), py(curve[i].P));
      doc.circle(px(point.M), py(point.P), 1.2);
      doc.text(name, px(point.M) + 2, py(point.P));
    });

    doc.save('Haya_column_calculation.pdf');
  };

  return (
    <div className="mx-auto grid max-w-6xl grid-cols-1 gap-6 lg:grid-cols-[360px_1fr]">
      <div className={`${CARD} space-y-4 self-start`}>
        {select('Design code', 'code', CODES)}
        {select('Column type', 'shape', SHAPES)}

        <div className="grid grid-cols-2 gap-3">
          {field('b', circle ? 'Diameter (mm)' : 'Width, along X (mm)')}
          {!circle && field('h', 'Depth, along Y (mm)')}
          {field('length', 'Length (m)')}
          {field('k', 'Effective length factor')}
          {field('fc', input.code === 'BS8110' ? 'Cube strength fcu (MPa)' : 'Concrete strength (MPa)')}
          {field('fy', 'Bar strength (MPa)')}
          {field('cover', 'Cover (mm)')}
          {field('barDiam', 'Bar size (mm)')}
          {field('tieDiam', 'Tie size (mm)')}
          {circle && field('nCircle', 'Number of bars')}
          {!circle && field('nx', 'Bars on top and bottom')}
          {!circle && field('ny', 'Bars on each side')}
        </div>

        {encased && (
          <div className="grid grid-cols-2 gap-3 border-t border-slate-800 pt-4">
            {field('ds', 'Steel depth (mm)')}
            {field('bf', 'Flange width (mm)')}
            {field('tw', 'Web thickness (mm)')}
            {field('tf', 'Flange thickness (mm)')}
            {field('fys', 'Steel strength (MPa)')}
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 border-t border-slate-800 pt-4">
          {field('Pu', 'Axial load Pu (kN)')}
          {field('Vu', 'Shear Vu (kN)')}
          {field('Mux', 'Moment about X (kNm)')}
          {field('Muy', 'Moment about Y (kNm)')}
        </div>

        <button
          type="button"
          onClick={analyse}
          className="w-full rounded-full bg-sky-500 py-3 font-bold text-slate-950 transition-colors hover:bg-sky-400"
        >
          Analyse column
        </button>
        {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
      </div>

      <div className="min-w-0 space-y-6">
        <div className={`${CARD} grid grid-cols-1 gap-4 md:grid-cols-2`}>
          <SectionDrawing input={input} />
          <ColumnView input={input} />
        </div>

        {result && (
          <div className="page-in space-y-6">
            <div className={`${CARD} space-y-3`}>
              <p className={`text-center text-lg font-extrabold ${result.pass ? 'text-emerald-400' : 'text-red-400'}`}>
                {result.pass ? 'All checks pass' : 'Some checks fail'}
              </p>
              {result.slender && (
                <p className="text-center text-sm text-red-400">
                  This column is slender, so the moment results here are not enough to design it.
                </p>
              )}
              {result.checks.map((c) => (
                <div key={c.name} className="flex justify-between gap-3 border-b border-slate-800 pb-2 text-sm">
                  <span className="text-slate-200">{c.name}</span>
                  <span className={c.pass ? 'text-emerald-400' : 'text-red-400'}>
                    {c.demand} {c.unit}, limit {c.limit} {c.unit}
                  </span>
                </div>
              ))}
              <ul className="space-y-1 text-xs text-amber-300">
                {NOTES.map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </ul>
            </div>

            <div className={CARD}>
              <h3 className="mb-3 text-center text-sm font-bold text-white">Interaction curves (kN against kNm)</h3>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <ScatterChart>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="M" type="number" name="Moment" unit=" kNm" stroke="#64748b" fontSize={11} />
                    <YAxis dataKey="P" type="number" name="Axial" unit=" kN" stroke="#64748b" fontSize={11} width={70} />
                    <ZAxis range={[60, 60]} />
                    <Tooltip contentStyle={{ backgroundColor: '#020617', borderColor: '#1e293b', fontSize: 12 }} />
                    <Legend />
                    <Scatter name="Capacity about X" data={result.curveX} line fill="#38bdf8" shape={() => <g />} />
                    <Scatter name="Capacity about Y" data={result.curveY} line fill="#34d399" shape={() => <g />} />
                    <Scatter name="Load about X" data={[result.applied.x]} fill="#f87171" />
                    <Scatter name="Load about Y" data={[result.applied.y]} fill="#fbbf24" />
                  </ScatterChart>
                </ResponsiveContainer>
              </div>
            </div>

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