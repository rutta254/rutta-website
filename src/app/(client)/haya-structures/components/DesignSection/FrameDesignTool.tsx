'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  designFrame,
  FRAME_CANDIDATES,
  previewFrameModel,
  suggestFrameSection,
  type FrameCode,
  type FrameDesignInput,
  type FrameInput,
  type SectionType,
} from '@/lib/structural/frameDesign';

const CODES: { id: FrameCode; label: string }[] = [
  { id: 'AISC360', label: 'AISC 360' },
  { id: 'EC3', label: 'Eurocode 3' },
  { id: 'BS5950', label: 'BS 5950' },
];

const START: FrameDesignInput = {
  code: 'AISC360',
  mode: '3D',
  base: 'fixed',
  spanX: 12,
  spanZ: 10,
  storyHeight: 3.5,
  stories: 3,
  baysX: 2,
  baysZ: 2,
  udl: 12,
  windX: 15,
  windZ: 10,
  selfWeight: true,
  section: 'IBEAM',
  b: 200,
  h: 300,
  t: 10,
  tw: 6.5,
  fy: 355,
  k: 1.5,
  nodeLoads: {},
  memberLoads: {},
  driftLimitRatio: 300,
  sagLimitRatio: 360,
  targetRatio: 0.9,
};

type NumKey =
  | 'spanX'
  | 'spanZ'
  | 'storyHeight'
  | 'stories'
  | 'baysX'
  | 'baysZ'
  | 'udl'
  | 'windX'
  | 'windZ'
  | 'b'
  | 'h'
  | 't'
  | 'tw'
  | 'fy'
  | 'k'
  | 'driftLimitRatio'
  | 'sagLimitRatio';

const CARD = 'rounded-2xl border border-amber-900/40 bg-slate-900/80 p-5';
const pill = (on: boolean) =>
  `rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all ${
    on
      ? 'border-amber-400 bg-amber-400 text-slate-950'
      : 'border-slate-800 bg-slate-950 text-slate-300 hover:border-amber-400'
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
        className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-2 text-sm text-slate-100 focus:border-amber-400 focus:outline-none"
      />
    </label>
  );
}

function FrameEnvelope3D({
  input,
  design,
}: {
  input: FrameDesignInput;
  design: ReturnType<typeof designFrame> | null;
}) {
  const mountRef = useRef<HTMLDivElement>(null);
  const geomKey = JSON.stringify([
    input.mode,
    input.spanX,
    input.spanZ,
    input.storyHeight,
    input.stories,
    input.baysX,
    input.baysZ,
    design?.governingRatio,
  ]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    let model;
    try {
      model = design?.analysis ?? previewFrameModel(input);
    } catch {
      return;
    }

    const size = Math.max(input.spanX, input.storyHeight * input.stories, input.mode === '3D' ? input.spanZ : 0);
    const points = model.nodes.map((n) => new THREE.Vector3(...n.p));
    const centre = new THREE.Box3().setFromPoints(points).getCenter(new THREE.Vector3());

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x020617);
    const camera = new THREE.PerspectiveCamera(40, mount.clientWidth / mount.clientHeight, 0.1, 2000);
    const flat = input.mode === '2D';
    camera.position.set(centre.x + (flat ? 0 : size), centre.y + (flat ? 0 : size * 0.6), centre.z + size * (flat ? 1.8 : 1.3));

    const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    mount.appendChild(renderer.domElement);
    scene.add(new THREE.AmbientLight(0xffffff, 1.3));

    const radius = size * 0.0045;
    model.members.forEach((m, i) => {
      const f = design?.analysis.forces[i];
      const color = !f ? 0x94a3b8 : !f.pass ? 0xef4444 : f.ratio > 0.75 ? 0xfbbf24 : 0x34d399;
      const dir = points[m.b].clone().sub(points[m.a]);
      const mesh = new THREE.Mesh(
        new THREE.CylinderGeometry(radius, radius, dir.length(), 6),
        new THREE.MeshStandardMaterial({ color })
      );
      mesh.position.copy(points[m.a]).add(points[m.b]).multiplyScalar(0.5);
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
      scene.add(mesh);
    });

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(centre);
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
  }, [geomKey]); // eslint-disable-line react-hooks/exhaustive-deps

  return <div ref={mountRef} className="frame-design-view h-80 w-full overflow-hidden rounded-xl" />;
}

export default function FrameDesignTool({ initialInput }: { initialInput?: Partial<FrameInput> }) {
  const [input, setInput] = useState<FrameDesignInput>({ ...START, ...initialInput });
  const [note, setNote] = useState('');
  const rootRef = useRef<HTMLDivElement>(null);

  let design: ReturnType<typeof designFrame> | null = null;
  let error = '';
  try {
    design = designFrame(input);
  } catch (err) {
    error = err instanceof Error ? err.message : 'Check frame inputs';
  }

  const layoutKeys = ['mode', 'stories', 'baysX', 'baysZ'];
  const set = (key: keyof FrameDesignInput, value: unknown) => {
    setNote('');
    setInput((prev) => ({
      ...prev,
      [key]: value,
      ...(layoutKeys.includes(key) ? { nodeLoads: {}, memberLoads: {} } : {}),
    }));
  };

  const field = (key: NumKey, label: string) => (
    <NumberField label={label} value={input[key]} onChange={(v) => set(key, v)} />
  );

  const suggest = () => {
    const pick = suggestFrameSection(input);
    if (!pick) {
      setNote('No preset section passed both strength and drift/sag limits.');
      return;
    }
    setInput((prev) => ({ ...prev, section: pick.section, b: pick.b, h: pick.h, t: pick.t, tw: pick.tw }));
    setNote(`Selected ${pick.label}.`);
  };

  const three = input.mode === '3D';
  const works = design !== null && design.problems.length === 0;

  const downloadPdf = () => {
    if (!design) return;
    const doc = new jsPDF();
    doc.setFontSize(14);
    doc.text('Haya Structures: steel frame design schedule', 14, 16);
    autoTable(doc, {
      startY: 22,
      head: [['Parameter', 'Value']],
      body: [
        ['Code / Mode / Base', `${input.code} · ${input.mode} · ${input.base}`],
        ['Section', `${input.section} ${input.b}×${input.h}×${input.t} mm (fy ${input.fy} MPa, K ${input.k})`],
        ['Area / Iz', `${design.props.A.toFixed(0)} mm² / ${(design.props.Iz / 1e6).toFixed(1)}×10⁶ mm⁴`],
        ['Governing ratio', `${design.governingRatio.toFixed(2)} (member #${design.governingMemberId})`],
        ['Storey drift', `${design.analysis.drift.toFixed(1)} / ${design.driftLimitMm.toFixed(1)} mm`],
        ['Beam sag', `${design.analysis.sag.toFixed(1)} / ${design.sagLimitMm.toFixed(1)} mm`],
        ['Steel weight', `${design.analysis.weightKg.toFixed(0)} kg`],
      ],
    });
    const canvas = rootRef.current?.querySelector<HTMLCanvasElement>('.frame-design-view canvas');
    if (canvas) {
      const y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;
      doc.addImage(canvas.toDataURL('image/png'), 'PNG', 14, y, 182, (182 * canvas.height) / canvas.width);
    }
    doc.save('Haya_frame_design.pdf');
  };

  return (
    <div ref={rootRef} className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap justify-center gap-2">
        {CODES.map((c) => (
          <button key={c.id} type="button" onClick={() => set('code', c.id)} className={pill(input.code === c.id)}>
            {c.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[340px_1fr]">
        <div className={`${CARD} space-y-4 self-start`}>
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-amber-400">Frame Design</span>
            <span className="text-xs text-slate-400">Live sizing</span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(['2D', '3D'] as const).map((m) => (
              <button key={m} type="button" onClick={() => set('mode', m)} className={pill(input.mode === m)}>
                {m} frame
              </button>
            ))}
            {(['fixed', 'pinned'] as const).map((b) => (
              <button key={b} type="button" onClick={() => set('base', b)} className={pill(input.base === b)}>
                {b} base
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2">
            {field('spanX', 'Length X (m)')}
            {field('baysX', 'Bays X')}
            {three && field('spanZ', 'Width Z (m)')}
            {three && field('baysZ', 'Bays Z')}
            {field('storyHeight', 'Story ht (m)')}
            {field('stories', 'Stories')}
            {field('udl', 'Beam UDL (kN/m)')}
            {field('windX', 'Wind X (kN)')}
            {three && field('windZ', 'Wind Z (kN)')}
          </div>

          <div className="space-y-2 border-t border-slate-800 pt-3">
            <div className="flex flex-wrap gap-1.5">
              {(['IBEAM', 'RHS', 'CHS'] as SectionType[]).map((s) => (
                <button key={s} type="button" onClick={() => set('section', s)} className={pill(input.section === s)}>
                  {s}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2">
              {input.section !== 'CHS' && field('b', 'Width b (mm)')}
              {field('h', input.section === 'CHS' ? 'Diameter (mm)' : 'Depth h (mm)')}
              {field('t', 'Flange/wall t (mm)')}
              {input.section === 'IBEAM' && field('tw', 'Web tw (mm)')}
              {field('fy', 'fy (MPa)')}
              {field('k', 'Factor K')}
              {field('driftLimitRatio', 'Drift H/n')}
              {field('sagLimitRatio', 'Sag L/n')}
            </div>
            <button
              type="button"
              onClick={suggest}
              className="w-full rounded-full border border-amber-400 py-2 text-sm font-bold text-amber-300 hover:bg-amber-400 hover:text-slate-950"
            >
              Suggest section ({FRAME_CANDIDATES.length} presets)
            </button>
            {note && <p className="text-xs text-slate-300">{note}</p>}
          </div>
        </div>

        <div className="min-w-0 space-y-6">
          {error && <p role="alert" className={`${CARD} text-sm text-red-400`}>{error}</p>}
          {design && (
            <>
              <div className={CARD}>
                <FrameEnvelope3D input={input} design={design} />
                <p className="mt-2 text-center text-xs text-slate-500">
                  Green: ≤0.75 · Amber: ≤1.0 · Red: fail. Governing member: #{design.governingMemberId}
                </p>
              </div>
              <div className={`${CARD} space-y-3`}>
                <p className={`text-center text-lg font-extrabold ${works ? 'text-emerald-400' : 'text-red-400'}`}>
                  {works ? 'Frame design checks pass' : 'Upsize section or adjust bracing'}
                </p>
                {design.problems.map((p) => (
                  <p key={p} className="text-sm text-red-400">{p}</p>
                ))}
                <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
                  <div className="rounded-xl border border-slate-800 bg-slate-950 p-3">
                    <div className="text-slate-400">Peak utilization</div>
                    <div className="font-bold text-white">{design.governingRatio.toFixed(2)} (#{design.governingMemberId})</div>
                  </div>
                  <div className="rounded-xl border border-slate-800 bg-slate-950 p-3">
                    <div className="text-slate-400">Drift / Sag</div>
                    <div className="font-bold text-white">
                      {design.analysis.drift.toFixed(1)} / {design.analysis.sag.toFixed(1)} mm
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-800 bg-slate-950 p-3">
                    <div className="text-slate-400">Total steel</div>
                    <div className="font-bold text-white">{design.analysis.weightKg.toFixed(0)} kg</div>
                  </div>
                </div>
                <div className="pt-1 text-center">
                  <button
                    type="button"
                    onClick={downloadPdf}
                    className="rounded-full bg-amber-400 px-6 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-300"
                  >
                    Download Design PDF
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
