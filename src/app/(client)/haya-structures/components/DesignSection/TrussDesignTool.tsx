'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  designTruss,
  is3D,
  previewTrussModel,
  suggestTrussSection,
  TRUSS_CANDIDATES,
  type TrussCode,
  type TrussDesignInput,
  type TrussInput,
  type TrussSectionType,
  type TrussShape,
} from '@/lib/structural/trussDesign';

const CODES: { id: TrussCode; label: string }[] = [
  { id: 'AISC360', label: 'AISC 360' },
  { id: 'EC3', label: 'Eurocode 3' },
  { id: 'BS5950', label: 'BS 5950' },
];

const SHAPES: [TrussShape, string][] = [
  ['pratt', 'Flat Pratt'],
  ['howe', 'Flat Howe'],
  ['warren', 'Warren'],
  ['pitched_pratt', 'Pitched Pratt'],
  ['pitched_howe', 'Pitched Howe'],
  ['fink', 'Fink'],
  ['king_post', 'King post'],
  ['queen_post', 'Queen post'],
  ['scissors', 'Scissors'],
  ['bowstring', 'Bowstring'],
  ['space_grid', '3D space grid'],
  ['triangular_prism', '3D triangular truss'],
  ['dome', '3D dome'],
];

const START: TrussDesignInput = {
  code: 'AISC360',
  shape: 'pratt',
  span: 18,
  height: 2.5,
  width: 6,
  bays: 6,
  baysY: 3,
  topLoad: 8.5,
  bottomLoad: 2,
  areaLoad: 2,
  selfWeight: true,
  section: 'RHS',
  b: 100,
  h: 100,
  t: 5,
  tw: 5,
  fy: 355,
  nodeLoads: {},
  deflectionLimitRatio: 360,
  targetRatio: 0.9,
};

type NumKey =
  | 'span'
  | 'height'
  | 'width'
  | 'bays'
  | 'baysY'
  | 'topLoad'
  | 'bottomLoad'
  | 'areaLoad'
  | 'b'
  | 'h'
  | 't'
  | 'tw'
  | 'fy'
  | 'deflectionLimitRatio';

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

function TrussDesignView({
  input,
  design,
}: {
  input: TrussDesignInput;
  design: ReturnType<typeof designTruss> | null;
}) {
  const mountRef = useRef<HTMLDivElement>(null);
  const geomKey = JSON.stringify([
    input.shape,
    input.span,
    input.height,
    input.width,
    input.bays,
    input.baysY,
    design?.governingRatio,
  ]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    let model;
    try {
      model = design?.analysis ?? previewTrussModel(input);
    } catch {
      return;
    }

    const points = model.nodes.map((n) => new THREE.Vector3(n.x, n.y, n.z));
    const box = new THREE.Box3().setFromPoints(points);
    const centre = box.getCenter(new THREE.Vector3());
    const size = Math.max(box.getSize(new THREE.Vector3()).length(), 1);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x020617);
    const camera = new THREE.PerspectiveCamera(40, mount.clientWidth / mount.clientHeight, 0.1, 2000);
    camera.position.set(
      centre.x + (is3D(input.shape) ? size * 0.6 : 0),
      centre.y + size * (is3D(input.shape) ? 0.5 : 0.1),
      centre.z + size * 0.9
    );

    const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    mount.appendChild(renderer.domElement);
    scene.add(new THREE.AmbientLight(0xffffff, 1.4));

    const radius = size * 0.0035;
    model.members.forEach(([a, b], i) => {
      const f = design?.analysis.forces[i];
      const color = !f ? 0x94a3b8 : !f.pass ? 0xef4444 : f.force >= 0 ? 0x38bdf8 : 0x34d399;
      const dir = points[b].clone().sub(points[a]);
      const mesh = new THREE.Mesh(
        new THREE.CylinderGeometry(radius, radius, dir.length(), 6),
        new THREE.MeshStandardMaterial({ color })
      );
      mesh.position.copy(points[a]).add(points[b]).multiplyScalar(0.5);
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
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

  return <div ref={mountRef} className="truss-design-view h-80 w-full overflow-hidden rounded-xl" />;
}

export default function TrussDesignTool({ initialInput }: { initialInput?: Partial<TrussInput> }) {
  const [input, setInput] = useState<TrussDesignInput>({ ...START, ...initialInput });
  const [note, setNote] = useState('');
  const rootRef = useRef<HTMLDivElement>(null);

  let design: ReturnType<typeof designTruss> | null = null;
  let error = '';
  try {
    design = designTruss(input);
  } catch (err) {
    error = err instanceof Error ? err.message : 'Check truss inputs';
  }

  const set = (key: keyof TrussDesignInput, value: unknown) => {
    setNote('');
    setInput((prev) => ({
      ...prev,
      [key]: value,
      ...(['shape', 'bays', 'baysY'].includes(key) ? { nodeLoads: {} } : {}),
    }));
  };

  const field = (key: NumKey, label: string) => (
    <NumberField label={label} value={input[key]} onChange={(v) => set(key, v)} />
  );

  const suggest = () => {
    const pick = suggestTrussSection(input);
    if (!pick) {
      setNote('No preset section passed strength, slenderness, and deflection limits.');
      return;
    }
    setInput((prev) => ({ ...prev, section: pick.section, b: pick.b, h: pick.h, t: pick.t, tw: pick.tw }));
    setNote(`Selected ${pick.label}.`);
  };

  const threeD = is3D(input.shape);
  const fixedShape = ['fink', 'king_post', 'queen_post'].includes(input.shape);
  const works = design !== null && design.problems.length === 0;

  const downloadPdf = () => {
    if (!design) return;
    const doc = new jsPDF();
    doc.setFontSize(14);
    doc.text('Haya Structures: truss design schedule', 14, 16);
    autoTable(doc, {
      startY: 22,
      head: [['Parameter', 'Value']],
      body: [
        ['Code / Shape', `${input.code} · ${input.shape}`],
        ['Section', `${input.section} ${input.b}×${input.h}×${input.t} mm (fy ${input.fy} MPa)`],
        ['Area / r_min', `${design.props.area.toFixed(0)} mm² / ${design.props.r.toFixed(1)} mm`],
        ['Governing ratio', `${design.governingRatio.toFixed(2)} (member #${design.governingMemberId})`],
        ['Max slenderness', `${design.maxSlenderness.toFixed(0)} (limit ${design.slendernessLimit})`],
        ['Deflection', `${design.analysis.deflection.toFixed(1)} / ${design.deflectionLimitMm.toFixed(1)} mm`],
        ['Steel weight', `${design.analysis.weightKg.toFixed(0)} kg`],
      ],
    });
    const canvas = rootRef.current?.querySelector<HTMLCanvasElement>('.truss-design-view canvas');
    if (canvas) {
      const y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;
      doc.addImage(canvas.toDataURL('image/png'), 'PNG', 14, y, 182, (182 * canvas.height) / canvas.width);
    }
    doc.save('Haya_truss_design.pdf');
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
            <span className="text-xs font-semibold uppercase tracking-wider text-amber-400">Truss Design</span>
            <span className="text-xs text-slate-400">Member sizing</span>
          </div>

          <label className="block text-xs text-slate-400">
            Truss shape
            <select
              value={input.shape}
              onChange={(e) => set('shape', e.target.value as TrussShape)}
              className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-2 text-sm text-slate-100"
            >
              {SHAPES.map(([id, label]) => (
                <option key={id} value={id}>{label}</option>
              ))}
            </select>
          </label>

          <div className="grid grid-cols-2 gap-2">
            {field('span', input.shape === 'dome' ? 'Diameter (m)' : 'Span (m)')}
            {field('height', 'Height (m)')}
            {threeD && input.shape !== 'dome' && field('width', 'Width (m)')}
            {!fixedShape && field('bays', input.shape === 'dome' ? 'Segments' : 'Bays')}
            {input.shape === 'space_grid' && field('baysY', 'Bays across')}
            {input.shape === 'dome' && field('baysY', 'Rings')}
            {!threeD && field('topLoad', 'Top (kN/m)')}
            {!threeD && field('bottomLoad', 'Bottom (kN/m)')}
            {threeD && field('areaLoad', 'Area (kN/m²)')}
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-400">
            <input type="checkbox" checked={input.selfWeight} onChange={(e) => set('selfWeight', e.target.checked)} />
            Include self-weight
          </label>

          <div className="space-y-2 border-t border-slate-800 pt-3">
            <div className="flex flex-wrap gap-1.5">
              {(['RHS', 'CHS', 'IBEAM', 'ANGLE'] as TrussSectionType[]).map((s) => (
                <button key={s} type="button" onClick={() => set('section', s)} className={pill(input.section === s)}>
                  {s}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2">
              {input.section !== 'CHS' && field('b', 'Width b (mm)')}
              {field('h', input.section === 'CHS' ? 'Diameter (mm)' : 'Depth h (mm)')}
              {field('t', 'Thickness t (mm)')}
              {input.section === 'IBEAM' && field('tw', 'Web tw (mm)')}
              {field('fy', 'fy (MPa)')}
              {field('deflectionLimitRatio', 'Deflect L/n')}
            </div>
            <button
              type="button"
              onClick={suggest}
              className="w-full rounded-full border border-amber-400 py-2 text-sm font-bold text-amber-300 hover:bg-amber-400 hover:text-slate-950"
            >
              Suggest section ({TRUSS_CANDIDATES.length} presets)
            </button>
            {note && <p className="text-xs text-slate-300">{note}</p>}
          </div>
        </div>

        <div className="min-w-0 space-y-6">
          {error && <p role="alert" className={`${CARD} text-sm text-red-400`}>{error}</p>}
          {design && (
            <>
              <div className={CARD}>
                <TrussDesignView input={input} design={design} />
                <p className="mt-2 text-center text-xs text-slate-500">
                  Blue: tension · Green: compression · Red: fail. Governing: #{design.governingMemberId}
                </p>
              </div>
              <div className={`${CARD} space-y-3`}>
                <p className={`text-center text-lg font-extrabold ${works ? 'text-emerald-400' : 'text-red-400'}`}>
                  {works ? 'Truss design checks pass' : 'Upsize section or adjust geometry'}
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
                    <div className="text-slate-400">Slenderness / Deflection</div>
                    <div className="font-bold text-white">
                      {design.maxSlenderness.toFixed(0)} · {design.analysis.deflection.toFixed(1)} mm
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
