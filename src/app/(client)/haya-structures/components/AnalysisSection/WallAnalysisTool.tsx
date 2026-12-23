'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { analyseWall, type WallInput } from '@/lib/structural/wallSection';

const OPTIONS = {
  code: [['ACI318', 'ACI 318'], ['EC2', 'Eurocode 2'], ['BS8110', 'BS 8110']],
  type: [['basement', 'Basement wall'], ['retaining', 'Retaining wall stem'], ['shear', 'Shear wall']],
  support: [['pinned_pinned', 'Pinned top and bottom'], ['fixed_pinned', 'Fixed base, pinned top'], ['fixed_fixed', 'Fixed top and bottom'], ['fixed_free', 'Cantilever from base']],
};

const START: WallInput = {
  code: 'ACI318', type: 'basement', support: 'pinned_pinned', length: 3000, height: 3500, thickness: 300, cover: 40,
  phi: 30, gamma: 18, surcharge: 10, vDiam: 16, vSpacing: 150, hDiam: 12, hSpacing: 200, layers: 2,
  fc: 30, fy: 420, Pu: 300, Mu: 180, Vu: 120,
};
type ChoiceKey = 'code' | 'type' | 'support';
type NumberKey = Exclude<keyof WallInput, ChoiceKey>;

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

// Wall and reinforcement, drawn to size
function WallView({ input }: { input: WallInput }) {
  const mountRef = useRef<HTMLDivElement>(null);
  const { length, height, thickness, cover, vSpacing, hSpacing, vDiam, hDiam, layers } = input;

  useEffect(() => {
    const mount = mountRef.current;
    const L = length / 1000;
    const H = height / 1000;
    const t = thickness / 1000;
    const c = cover / 1000;
    if (!mount || !(L > 0 && H > 0 && t > 0 && vSpacing >= 50 && hSpacing >= 50) || L > 50 || H > 30) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x020617);
    const camera = new THREE.PerspectiveCamera(40, mount.clientWidth / mount.clientHeight, 0.1, 1000);
    const size = Math.max(L, H);
    camera.position.set(size * 0.9, H * 0.9, size * 1.5);

    const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    mount.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 0.9));
    const sun = new THREE.DirectionalLight(0xffffff, 1.2);
    sun.position.set(5, 10, 8);
    scene.add(sun);

    const add = (w: number, h: number, d: number, x: number, y: number, z: number, color: number, opacity = 1) => {
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, d),
        new THREE.MeshStandardMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity === 1 })
      );
      mesh.position.set(x, y, z);
      scene.add(mesh);
    };

    add(L, H, t, 0, H / 2, 0, 0x94a3b8, 0.3);
    const faces = layers === 2 ? [-t / 2 + c, t / 2 - c] : [0];
    faces.forEach((z) => {
      for (let x = c; x <= L - c; x += vSpacing / 1000) add(vDiam / 1000, H, vDiam / 1000, x - L / 2, H / 2, z, 0xf87171);
      for (let y = c; y <= H - c; y += hSpacing / 1000) add(L - 2 * c, hDiam / 1000, hDiam / 1000, 0, y, z, 0x38bdf8);
    });

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, H / 2, 0);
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
  }, [length, height, thickness, cover, vSpacing, hSpacing, vDiam, hDiam, layers]);

  return <div ref={mountRef} id="wall-view" className="h-72 w-full overflow-hidden rounded-xl" />;
}

export default function WallAnalysisTool() {
  const [input, setInput] = useState<WallInput>(START);
  const [solved, setSolved] = useState<{ key: string; data: ReturnType<typeof analyseWall> } | null>(null);
  const [error, setError] = useState('');

  const key = JSON.stringify(input);
  // Results are hidden as soon as any input changes
  const result = solved?.key === key ? solved.data : null;
  const shear = input.type === 'shear';
  const label = (name: ChoiceKey) => OPTIONS[name].find(([id]) => id === input[name])![1];

  const field = (name: NumberKey, text: string) => (
    <NumberField label={text} value={input[name]} onChange={(n) => setInput((old) => ({ ...old, [name]: n }))} />
  );
  const select = (text: string, name: ChoiceKey) => (
    <label className="block text-xs text-slate-400">
      {text}
      <select value={input[name]} onChange={(e) => setInput({ ...input, [name]: e.target.value } as WallInput)} className={FIELD}>
        {OPTIONS[name].map(([id, title]) => (
          <option key={id} value={id}>{title}</option>
        ))}
      </select>
    </label>
  );

  const analyse = () => {
    try {
      setSolved({ key, data: analyseWall(input) });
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
    doc.text('Haya Structures: wall calculation', 14, 16);
    doc.setFontSize(9);
    doc.text(`${label('code')}, ${label('type')}, ${label('support')}, ${new Date().toLocaleDateString()}`, 14, 22);

    autoTable(doc, {
      startY: 26,
      head: [['Input', 'Value']],
      body: [
        ['Length, height, thickness', `${input.length}, ${input.height}, ${input.thickness} mm`],
        ['Concrete, steel, cover', `${input.fc} MPa, ${input.fy} MPa, ${input.cover} mm`],
        ['Vertical bars', `${input.vDiam} @ ${input.vSpacing} mm, ${input.layers} layer(s)`],
        ['Horizontal bars', `${input.hDiam} @ ${input.hSpacing} mm`],
        ['Axial load', `${input.Pu} kN`],
        ...(shear
          ? [['Moment, shear', `${input.Mu} kNm, ${input.Vu} kN`]]
          : [['Soil', `friction ${input.phi} deg, ${input.gamma} kN/m3, surcharge ${input.surcharge} kPa, K = ${result.soil!.K.toFixed(3)}`]]),
      ],
    });
    autoTable(doc, {
      head: [['Check', 'Value', 'Limit or capacity', 'Result']],
      body: result.checks.map((c) => [c.name, `${c.demand} ${c.unit}`, `${c.limit} ${c.unit}`, c.pass ? 'Pass' : 'Fail']),
    });
    autoTable(doc, { head: [['Notes']], body: result.notes.map((n) => [n]) });

    let y = (doc as any).lastAutoTable.finalY + 12;
    if (y > 250) {
      doc.addPage();
      y = 20;
    }
    doc.text('Checked by: ______________________', 14, y);
    doc.text('Signature and date: ______________________', 110, y);

    const canvas = document.querySelector<HTMLCanvasElement>('#wall-view canvas');
    if (canvas) {
      doc.addPage();
      doc.addImage(canvas.toDataURL('image/png'), 'PNG', 14, 14, 182, (182 * canvas.height) / canvas.width);
    }
    doc.save('Haya_wall_calculation.pdf');
  };

  return (
    <div className="mx-auto grid max-w-6xl grid-cols-1 gap-6 lg:grid-cols-[360px_1fr]">
      <div className={`${CARD} space-y-4 self-start`}>
        {select('Design code', 'code')}
        {select('Wall type', 'type')}
        {select('Support', 'support')}

        <div className="grid grid-cols-2 gap-3">
          {field('length', 'Length (mm)')}
          {field('height', 'Height (mm)')}
          {field('thickness', 'Thickness (mm)')}
          {field('cover', 'Cover (mm)')}
          {field('fc', input.code === 'BS8110' ? 'Cube strength fcu (MPa)' : 'Concrete strength (MPa)')}
          {field('fy', 'Steel strength (MPa)')}
          {field('vDiam', 'Vertical bar (mm)')}
          {field('vSpacing', 'Vertical spacing (mm)')}
          {field('hDiam', 'Horizontal bar (mm)')}
          {field('hSpacing', 'Horizontal spacing (mm)')}
          <label className="block text-xs text-slate-400">
            Bar layers
            <select value={input.layers} onChange={(e) => setInput({ ...input, layers: Number(e.target.value) })} className={FIELD}>
              <option value={1}>One, central</option>
              <option value={2}>Two, one per face</option>
            </select>
          </label>
        </div>

        <div className="grid grid-cols-2 gap-3 border-t border-slate-800 pt-4">
          {field('Pu', 'Factored axial load (kN)')}
          {shear && field('Mu', 'Factored moment (kNm)')}
          {shear && field('Vu', 'Factored shear (kN)')}
          {!shear && field('phi', 'Soil friction angle (°)')}
          {!shear && field('gamma', 'Soil weight (kN/m³)')}
          {!shear && field('surcharge', 'Surcharge (kPa)')}
        </div>

        <button
          type="button"
          onClick={analyse}
          className="w-full rounded-full bg-sky-500 py-3 font-bold text-slate-950 transition-colors hover:bg-sky-400"
        >
          Analyse wall
        </button>
        {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
      </div>

      <div className="min-w-0 space-y-6">
        <div className={CARD}>
          <WallView input={input} />
          <p className="mt-2 text-center text-xs text-slate-500">Drag to rotate, scroll to zoom</p>
        </div>

        {result && (
          <div className="page-in space-y-6">
            <div className={`${CARD} space-y-3`}>
              <p className={`text-center text-lg font-extrabold ${result.pass ? 'text-emerald-400' : 'text-red-400'}`}>
                {result.pass ? 'All checks pass' : 'Some checks fail'}
              </p>
              {result.checks.map((c) => (
                <div key={c.name} className="flex justify-between gap-3 border-b border-slate-800 pb-2 text-sm">
                  <span className="text-slate-200">{c.name}</span>
                  <span className={c.pass ? 'text-emerald-400' : 'text-red-400'}>
                    {c.demand} {c.unit}, limit {c.limit} {c.unit}
                  </span>
                </div>
              ))}
              <ul className="space-y-1 text-xs text-amber-300">
                {result.notes.map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </ul>
            </div>

            {result.soil &&
              ([['moment', 'Bending moment up the wall (kNm/m)', '#38bdf8'], ['shear', 'Shear up the wall (kN/m)', '#f87171']] as const).map(
                ([name, title, color]) => (
                  <div key={name} className={CARD}>
                    <h3 className="mb-3 text-center text-sm font-bold text-white">{title}</h3>
                    <div className="h-44">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={result.soil!.x.map((x, i) => ({ x, value: result.soil![name][i] }))}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                          <XAxis dataKey="x" type="number" domain={[0, input.height / 1000]} unit=" m" stroke="#64748b" fontSize={11} />
                          <YAxis stroke="#64748b" fontSize={11} />
                          <Tooltip contentStyle={{ backgroundColor: '#020617', borderColor: '#1e293b', fontSize: 12 }} />
                          <Area dataKey="value" name={title} stroke={color} fill={color} fillOpacity={0.15} />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                )
              )}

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