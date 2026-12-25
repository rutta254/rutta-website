'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  designWall,
  suggestWallThickness,
  WALL_CODES,
  type Support,
  type WallCode,
  type WallDesignInput,
  type WallDesignResult,
  type WallType,
} from '@/lib/structural/wallDesign';

const WALL_TYPES: { id: WallType; label: string }[] = [
  { id: 'shear', label: 'Shear wall' },
  { id: 'basement', label: 'Basement' },
  { id: 'retaining', label: 'Retaining' },
];

const SUPPORTS: { id: Support; label: string }[] = [
  { id: 'pinned_pinned', label: 'Pinned-pinned' },
  { id: 'fixed_free', label: 'Cantilever' },
  { id: 'fixed_fixed', label: 'Fixed-fixed' },
  { id: 'fixed_pinned', label: 'Propped' },
];

const START: WallDesignInput = {
  code: 'EC2',
  type: 'shear',
  support: 'fixed_free',
  length: 4.0,
  height: 3.2,
  thickness: 250,
  cover: 30,
  layers: 2,
  phi: 30,
  gamma: 18,
  surcharge: 10,
  fc: 30,
  fy: 500,
  Pu: 900,
  Mu: 350,
  Vu: 240,
  vDiam: 16,
  vSpacing: 200,
  hDiam: 12,
  hSpacing: 200,
};

type NumKey = Exclude<keyof WallDesignInput, 'code' | 'type' | 'support' | 'layers'>;

const CARD = 'rounded-2xl border border-slate-800 bg-slate-900/70 p-5';
const pill = (on: boolean) =>
  `rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all ${
    on
      ? 'border-sky-500 bg-sky-500 text-slate-950'
      : 'border-slate-800 bg-slate-950 text-slate-300 hover:border-sky-400'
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
        className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-2 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
      />
    </label>
  );
}

function WallCage({ input }: { input: WallDesignInput }) {
  const mountRef = useRef<HTMLDivElement>(null);
  const key = JSON.stringify([
    input.length,
    input.height,
    input.thickness,
    input.layers,
    input.vDiam,
    input.vSpacing,
    input.hDiam,
    input.hSpacing,
  ]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    const L = input.length;
    const H = input.height;
    const t = input.thickness / 1000;
    const vR = Math.max(input.vDiam / 1000, 0.012);
    const hR = Math.max(input.hDiam / 1000, 0.01);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x020617);
    const camera = new THREE.PerspectiveCamera(35, mount.clientWidth / mount.clientHeight, 0.05, 500);
    camera.position.set(L * 0.75, H * 0.55, Math.max(L, H) * 1.35);

    const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    mount.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 1.1));
    const sun = new THREE.DirectionalLight(0xffffff, 1.4);
    sun.position.set(4, 7, 5);
    scene.add(sun);

    const add = (w: number, h: number, d: number, x: number, y: number, z: number, color: number, opacity = 1) => {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, d),
        new THREE.MeshStandardMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity === 1 })
      );
      m.position.set(x, y, z);
      scene.add(m);
    };

    add(L, H, t, 0, 0, 0, 0x94a3b8, 0.18);

    const c = Math.min(input.cover / 1000, t * 0.35);
    const zOffsets = input.layers === 2 ? [-t / 2 + c, t / 2 - c] : [0];
    const vStep = Math.max(input.vSpacing / 1000, 0.12);
    const hStep = Math.max(input.hSpacing / 1000, 0.12);

    for (const z of zOffsets) {
      for (let x = -L / 2 + c; x <= L / 2 - c + 1e-6; x += vStep) {
        add(vR, H - 2 * c, vR, x, 0, z, 0xf87171);
      }
      for (let y = -H / 2 + c; y <= H / 2 - c + 1e-6; y += hStep) {
        add(L - 2 * c, hR, hR, 0, y, z, 0x38bdf8);
      }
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

  return <div ref={mountRef} className="wall-cage h-80 w-full overflow-hidden rounded-xl" />;
}

function Drawings({ input, design }: { input: WallDesignInput; design: WallDesignResult }) {
  const t = input.thickness;
  const pad = t * 0.25;
  const zOffsets = input.layers === 2 ? [input.cover + input.vDiam / 2, t - input.cover - input.vDiam / 2] : [t / 2];

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-[1fr_220px]">
      <svg viewBox="0 0 620 220" className="w-full" role="img" aria-label="Wall elevation">
        <rect x="130" y="24" width="360" height="150" fill="#334155" stroke="#94a3b8" />
        {Array.from({ length: Math.min(18, Math.floor((input.length * 1000) / input.vSpacing) + 1) }, (_, n) => {
          const x = 138 + n * (344 / 17);
          return <line key={x} x1={x} y1="30" x2={x} y2="168" stroke="#f87171" strokeWidth="1.5" />;
        })}
        {Array.from({ length: 6 }, (_, n) => {
          const y = 38 + n * 24;
          return <line key={y} x1="136" y1={y} x2="484" y2={y} stroke="#38bdf8" strokeWidth="1.5" />;
        })}
        <text x="310" y="204" fill="#94a3b8" fontSize="13" textAnchor="middle">
          {input.length} m × {input.height} m · V: T{input.vDiam}@{input.vSpacing} · H: T{input.hDiam}@{input.hSpacing}
        </text>
      </svg>

      <svg viewBox={`${-pad} ${-pad} ${t + 2 * pad} ${t + 2 * pad}`} className="h-56 w-full" role="img" aria-label="Wall cross-section">
        <rect x={0} y={0} width={t} height={t} fill="#334155" stroke="#94a3b8" strokeWidth={t / 120} />
        {zOffsets.map((z) => (
          <circle key={z} cx={z} cy={t / 2} r={Math.max(input.vDiam / 2, 6)} fill="#f87171" />
        ))}
        <text x={t / 2} y={t + pad * 0.75} fill="#e2e8f0" fontSize={t / 12} textAnchor="middle">
          t = {t} mm ({design.analysis.pass ? 'PASS' : 'CHECK'})
        </text>
      </svg>
    </div>
  );
}

export default function WallDesignTool({ initialInput }: { initialInput?: Partial<WallDesignInput> }) {
  const [input, setInput] = useState<WallDesignInput>({ ...START, ...initialInput });
  const [note, setNote] = useState('');
  const rootRef = useRef<HTMLDivElement>(null);

  let design: WallDesignResult | null = null;
  let error = '';
  try {
    design = designWall(input);
  } catch (err) {
    error = err instanceof Error ? err.message : 'Check the wall inputs';
  }

  const set = <K extends keyof WallDesignInput>(key: K, value: WallDesignInput[K]) => {
    setNote('');
    setInput((prev) => ({ ...prev, [key]: value }));
  };
  const field = (key: NumKey, label: string) => (
    <NumberField label={label} value={input[key]} onChange={(v) => set(key, v)} />
  );

  const suggest = () => {
    const t = suggestWallThickness(input);
    if (t) set('thickness', t);
    setNote(t ? `Thickness set to ${t} mm.` : 'No thickness up to 900 mm passed all checks.');
  };

  const works = design !== null && design.problems.length === 0;

  const downloadPdf = () => {
    if (!design) return;
    const doc = new jsPDF();
    doc.setFontSize(14);
    doc.text('Haya Structures: wall design', 14, 16);
    doc.setFontSize(9);
    doc.text(`${WALL_CODES[input.code].name}, ${input.type}, ${new Date().toLocaleDateString()}`, 14, 22);
    autoTable(doc, {
      startY: 26,
      head: [['Check', 'Demand', 'Limit', 'Status']],
      body: design.analysis.checks.map((c) => [
        c.name,
        `${c.demand} ${c.unit}`.trim(),
        `${c.limit} ${c.unit}`.trim(),
        c.pass ? 'PASS' : 'FAIL',
      ]),
    });
    const canvas = rootRef.current?.querySelector<HTMLCanvasElement>('.wall-cage canvas');
    if (canvas) {
      const y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;
      doc.addImage(canvas.toDataURL('image/png'), 'PNG', 14, y, 182, (182 * canvas.height) / canvas.width);
    }
    doc.save('Haya_wall_design.pdf');
  };

  return (
    <div ref={rootRef} className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap justify-center gap-2">
        {(Object.keys(WALL_CODES) as WallCode[]).map((id) => (
          <button key={id} type="button" aria-pressed={input.code === id} onClick={() => set('code', id)} className={pill(input.code === id)}>
            {WALL_CODES[id].name}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[340px_1fr]">
        <div className={`${CARD} space-y-4 self-start`}>
          <div className="space-y-2">
            <h3 className="text-sm font-bold text-white">1. Type & support</h3>
            <div className="flex flex-wrap gap-1.5">
              {WALL_TYPES.map((t) => (
                <button key={t.id} type="button" onClick={() => set('type', t.id)} className={pill(input.type === t.id)}>
                  {t.label}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {SUPPORTS.map((s) => (
                <button key={s.id} type="button" onClick={() => set('support', s.id)} className={pill(input.support === s.id)}>
                  {s.label}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              {([1, 2] as const).map((n) => (
                <button key={n} type="button" onClick={() => set('layers', n)} className={pill(input.layers === n)}>
                  {n} layer{n > 1 ? 's' : ''}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 border-t border-slate-800 pt-3">
            {field('length', 'Length (m)')}
            {field('height', 'Height (m)')}
            {field('thickness', 'Thickness (mm)')}
            {field('cover', 'Cover (mm)')}
            {field('Pu', 'Axial Pu (kN)')}
            {field('Mu', 'Moment Mu (kNm)')}
            {field('Vu', 'Shear Vu (kN)')}
            {field('fc', WALL_CODES[input.code].cube ? 'Cube fcu (MPa)' : 'Cylinder fck (MPa)')}
            {field('fy', 'Steel fy (MPa)')}
            {field('vDiam', 'Vert bar (mm)')}
            {field('vSpacing', 'Vert spacing (mm)')}
            {field('hDiam', 'Horiz bar (mm)')}
            {field('hSpacing', 'Horiz spacing (mm)')}
            {input.type !== 'shear' && (
              <>
                {field('phi', 'Soil φ (deg)')}
                {field('gamma', 'γ (kN/m³)')}
                {field('surcharge', 'Surcharge (kN/m²)')}
              </>
            )}
          </div>

          <button
            type="button"
            onClick={suggest}
            className="w-full rounded-full border border-sky-500 py-2 text-sm font-bold text-sky-400 hover:bg-sky-500 hover:text-slate-950"
          >
            Suggest thickness
          </button>
          {note && <p className="text-xs text-slate-300">{note}</p>}
        </div>

        <div className="min-w-0 space-y-6">
          {error && <p role="alert" className={`${CARD} text-sm text-red-400`}>{error}</p>}
          {design && (
            <>
              <div className={CARD}>
                <WallCage input={input} />
                <p className="mt-2 text-center text-xs text-slate-500">Red: vertical bars. Blue: horizontal bars. Drag to rotate.</p>
              </div>
              <div className={CARD}>
                <Drawings input={input} design={design} />
              </div>
              <div className={`${CARD} space-y-3`}>
                <p className={`text-center text-lg font-extrabold ${works ? 'text-emerald-400' : 'text-red-400'}`}>
                  {works ? 'Wall checks pass' : 'Revise wall section or reinforcement'}
                </p>
                {design.problems.map((p) => (
                  <p key={p} className="text-sm text-red-400">{p}</p>
                ))}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-sm">
                  <div className="rounded-xl border border-slate-800 bg-slate-950 p-3">
                    <div className="text-slate-400">Vert steel (prov / min)</div>
                    <div className="font-bold text-white">
                      {design.asVertProv.toFixed(0)} / {design.asVertReq.toFixed(0)} mm²/m
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-800 bg-slate-950 p-3">
                    <div className="text-slate-400">Horiz steel (prov / min)</div>
                    <div className="font-bold text-white">
                      {design.asHorizProv.toFixed(0)} / {design.asHorizReq.toFixed(0)} mm²/m
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-800 bg-slate-950 p-3">
                    <div className="text-slate-400">Quantities</div>
                    <div className="font-bold text-white">
                      {design.concreteM3.toFixed(2)} m³ · {design.steelKg.toFixed(0)} kg
                    </div>
                  </div>
                </div>
                <div className="space-y-1 pt-1">
                  {design.analysis.checks.map((c) => (
                    <div key={c.name} className="flex justify-between border-b border-slate-800 pb-1.5 text-xs">
                      <span className="text-slate-300">{c.name}</span>
                      <span className={c.pass ? 'text-emerald-400' : 'text-red-400'}>
                        {c.demand} / {c.limit} {c.unit}
                      </span>
                    </div>
                  ))}
                </div>
                <p className="text-xs text-slate-500">{design.notes.join(' ')}</p>
                <div className="text-center">
                  <button
                    type="button"
                    onClick={downloadPdf}
                    className="rounded-full bg-sky-500 px-6 py-2.5 text-sm font-bold text-slate-950 hover:bg-sky-400"
                  >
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
