'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { designFoundation, type FoundationInput, type Kind } from '@/lib/structural/foundation';

const CODES = [['ACI318', 'ACI 318'], ['EC2', 'Eurocode 2']];
const KINDS = [
  ['pad', 'Pad footing'], ['strip', 'Strip footing under a wall'], ['combined', 'Combined, rectangular'],
  ['trapezoidal', 'Combined, trapezoidal'], ['strap', 'Strap footing'],
];

const START: FoundationInput = {
  code: 'ACI318', kind: 'pad', L: 2500, B: 2500, B2: 2500, L2: 2600, H: 550, cover: 50, bar: 16,
  cL: 400, cB: 400, edge: 300, spacing: 4500, strapB: 450, strapH: 800, qa: 220, gamma: 18, depth: 1500, fc: 30, fy: 500,
  Pd: 650, Pl: 350, MLd: 40, MLl: 20, MBd: 20, MBl: 10, P2d: 900, P2l: 450,
};
// Sensible starting sizes when the footing type changes
const SIZES: Record<Kind, Partial<FoundationInput>> = {
  pad: { L: 2500, B: 2500, cB: 400 },
  strip: { B: 1800, cB: 200, Pd: 200, Pl: 80 },
  combined: { L: 6000, B: 3000, cB: 400 },
  trapezoidal: { L: 6000, B: 2600, B2: 3400, cB: 400 },
  strap: { L: 2600, B: 2600, L2: 2800, B2: 2800, cB: 400 },
};
type NumberKey = Exclude<keyof FoundationInput, 'code' | 'kind'>;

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

function FoundationView({ input }: { input: FoundationInput }) {
  const mountRef = useRef<HTMLDivElement>(null);
  const { kind, L, B, B2, L2, H, cL, cB, edge, spacing, strapB, strapH } = input;

  useEffect(() => {
    const mount = mountRef.current;
    const length = (kind === 'strip' ? 3000 : L) / 1000;
    const width = B / 1000;
    const h = H / 1000;
    if (!mount || !(length > 0 && width > 0 && h > 0 && cB > 0) || length > 40) return;
    const two = kind === 'combined' || kind === 'trapezoidal' || kind === 'strap';
    const x1 = edge / 1000;
    const x2 = x1 + spacing / 1000;
    const total = kind === 'strap' ? x2 + L2 / 2000 : length;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x020617);
    const camera = new THREE.PerspectiveCamera(40, mount.clientWidth / mount.clientHeight, 0.1, 1000);
    const size = Math.max(total, width, 2);
    camera.position.set(size * 0.6, size * 0.9, size * 1.3);

    const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    mount.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 0.9));
    const sun = new THREE.DirectionalLight(0xffffff, 1.2);
    sun.position.set(5, 10, 8);
    scene.add(sun);

    // x runs along the length, measured from the left end
    const add = (geometry: THREE.BufferGeometry, color: number, x: number, y: number, z = 0) => {
      const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color }));
      mesh.position.set(x - total / 2, y, z);
      scene.add(mesh);
    };
    const box = (w: number, t: number, d: number, color: number, x: number, y: number) =>
      add(new THREE.BoxGeometry(w, t, d), color, x, y);

    if (kind === 'trapezoidal' && B2 > 0) {
      const outline = new THREE.Shape();
      outline.moveTo(0, -width / 2);
      outline.lineTo(length, -B2 / 2000);
      outline.lineTo(length, B2 / 2000);
      outline.lineTo(0, width / 2);
      outline.closePath();
      const slab = new THREE.ExtrudeGeometry(outline, { depth: h, bevelEnabled: false });
      slab.rotateX(-Math.PI / 2);
      add(slab, 0x64748b, 0, 0);
    } else {
      box(length, h, width, 0x64748b, length / 2, h / 2);
    }

    const column = (x: number, base: number) => box(cL / 1000, 0.8, cB / 1000, 0x38bdf8, x, base + 0.4);
    if (kind === 'pad') column(length / 2, h);
    if (kind === 'strip') box(length, 0.8, cB / 1000, 0x38bdf8, length / 2, h + 0.4);
    if (kind === 'strap') {
      if (L2 > 0 && B2 > 0) box(L2 / 1000, h, B2 / 1000, 0x64748b, x2, h / 2);
      box(x2 - x1, strapH / 1000, strapB / 1000, 0x0369a1, (x1 + x2) / 2, h + strapH / 2000);
    }
    if (two) [x1, x2].forEach((x) => column(x, kind === 'strap' ? h + strapH / 1000 : h));

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, h, 0);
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
  }, [kind, L, B, B2, L2, H, cL, cB, edge, spacing, strapB, strapH]);

  // Both tabs use this tool, so the canvas is found by class rather than id
  return <div ref={mountRef} className="foundation-view h-72 w-full overflow-hidden rounded-xl" />;
}

export default function FoundationTool() {
  const [input, setInput] = useState<FoundationInput>(START);
  const [solved, setSolved] = useState<{ key: string; data: ReturnType<typeof designFoundation> } | null>(null);
  const [error, setError] = useState('');
  const rootRef = useRef<HTMLDivElement>(null);

  const key = JSON.stringify(input);
  // Results are hidden as soon as any input changes
  const result = solved?.key === key ? solved.data : null;
  const { kind } = input;
  const two = kind === 'combined' || kind === 'trapezoidal' || kind === 'strap';

  const field = (name: NumberKey, label: string) => (
    <NumberField label={label} value={input[name]} onChange={(n) => setInput((old) => ({ ...old, [name]: n }))} />
  );
  const group = (title: string, children: React.ReactNode) => (
    <div className="space-y-2 border-t border-slate-800 pt-3">
      <h3 className="text-sm font-bold text-white">{title}</h3>
      <div className="grid grid-cols-2 gap-3">{children}</div>
    </div>
  );

  const analyse = () => {
    try {
      setSolved({ key, data: designFoundation(input) });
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
    doc.text('Haya Structures: foundation calculation', 14, 16);
    doc.setFontSize(9);
    doc.text(
      `${KINDS.find(([id]) => id === kind)![1]}, ${CODES.find(([id]) => id === input.code)![1]}, ${new Date().toLocaleDateString()}`,
      14, 22
    );
    autoTable(doc, {
      startY: 26,
      head: [['Input', 'Value']],
      body: [
        ['Footing', `${kind === 'strip' ? '' : `length ${input.L}, `}width ${input.B}, thickness ${input.H} mm`],
        ...(kind === 'trapezoidal' ? [['Width at column 2 end', `${input.B2} mm`]] : []),
        ...(kind === 'strap' ? [['Pad 2, strap beam', `${input.L2} x ${input.B2} mm, ${input.strapB} x ${input.strapH} mm`]] : []),
        ['Column or wall', kind === 'strip' ? `${input.cB} mm` : `${input.cL} x ${input.cB} mm`],
        ...(two ? [['Edge distance, spacing', `${input.edge}, ${input.spacing} mm`]] : []),
        ['Column 1 dead, live', `${input.Pd}, ${input.Pl} kN`],
        ...(two ? [['Column 2 dead, live', `${input.P2d}, ${input.P2l} kN`]] : []),
        ...(!two ? [['Moments (dead, live)', `along length ${input.MLd}, ${input.MLl}; across ${input.MBd}, ${input.MBl} kNm`]] : []),
        ['Soil', `allowable ${input.qa} kPa, ${input.gamma} kN/m3, founding depth ${input.depth} mm`],
        ['Concrete, steel, cover', `${input.fc} MPa, ${input.fy} MPa, ${input.cover} mm`],
      ],
    });
    autoTable(doc, {
      head: [['Check', 'Value', 'Limit', 'Result']],
      body: result.checks.map((c) => [c.name, `${c.demand} ${c.unit}`.replace('²', '2'), `${c.limit} ${c.unit}`.replace('²', '2'), c.pass ? 'Pass' : 'Fail']),
    });
    autoTable(doc, {
      head: [['Bars', 'Size mm', 'Number', 'Spacing mm', 'Length mm', 'Weight kg']],
      body: result.schedule.map((b) => [b.place, b.size, b.count, b.spacing ?? '-', b.length, b.kg.toFixed(1)]),
      foot: [['Total', '', '', '', '', result.steelKg.toFixed(1)]],
    });

    let y = (doc as any).lastAutoTable.finalY + 8;
    if (y > 260) {
      doc.addPage();
      y = 20;
    }
    if (result.links !== null) doc.text(`Strap beam links required: ${result.links} mm2 per metre`, 14, y);
    doc.text('Checked by: ______________________', 14, y + 10);
    doc.text('Signature and date: ______________________', 110, y + 10);

    const canvas = rootRef.current?.querySelector<HTMLCanvasElement>('.foundation-view canvas');
    if (canvas) {
      doc.addPage();
      doc.addImage(canvas.toDataURL('image/png'), 'PNG', 14, 14, 182, (182 * canvas.height) / canvas.width);
    }
    doc.save('Haya_foundation_calculation.pdf');
  };

  return (
    <div ref={rootRef} className="mx-auto grid max-w-6xl grid-cols-1 gap-6 lg:grid-cols-[360px_1fr]">
      <div className={`${CARD} space-y-4 self-start`}>
        <label className="block text-xs text-slate-400">
          Design code
          <select value={input.code} onChange={(e) => setInput({ ...input, code: e.target.value as FoundationInput['code'] })} className={FIELD}>
            {CODES.map(([id, title]) => (
              <option key={id} value={id}>{title}</option>
            ))}
          </select>
        </label>
        <label className="block text-xs text-slate-400">
          Footing type
          <select
            value={kind}
            onChange={(e) => {
              const next = e.target.value as Kind;
              setInput({ ...input, Pd: START.Pd, Pl: START.Pl, ...SIZES[next], kind: next });
            }}
            className={FIELD}
          >
            {KINDS.map(([id, title]) => (
              <option key={id} value={id}>{title}</option>
            ))}
          </select>
        </label>

        {group('Sizes (mm)', <>
          {kind !== 'strip' && field('L', kind === 'strap' ? 'Pad 1 length' : 'Length')}
          {field('B', kind === 'trapezoidal' ? 'Width, column 1 end' : kind === 'strap' ? 'Pad 1 width' : 'Width')}
          {kind === 'trapezoidal' && field('B2', 'Width, column 2 end')}
          {kind === 'strap' && field('L2', 'Pad 2 length')}
          {kind === 'strap' && field('B2', 'Pad 2 width')}
          {kind === 'strap' && field('strapB', 'Strap width')}
          {kind === 'strap' && field('strapH', 'Strap depth')}
          {field('H', 'Thickness')}
          {kind !== 'strip' && field('cL', 'Column, along length')}
          {field('cB', kind === 'strip' ? 'Wall thickness' : 'Column, across')}
          {two && field('edge', 'Left end to column 1')}
          {two && field('spacing', 'Column spacing')}
          {field('cover', 'Cover')}
          {field('bar', 'Bar size')}
        </>)}

        {group(kind === 'strip' ? 'Loads per metre of wall' : 'Unfactored loads', <>
          {field('Pd', two ? 'Column 1 dead (kN)' : 'Dead (kN)')}
          {field('Pl', two ? 'Column 1 live (kN)' : 'Live (kN)')}
          {two && field('P2d', 'Column 2 dead (kN)')}
          {two && field('P2l', 'Column 2 live (kN)')}
          {kind === 'pad' && field('MLd', 'Moment along length, dead')}
          {kind === 'pad' && field('MLl', 'Moment along length, live')}
          {(kind === 'pad' || kind === 'strip') && field('MBd', 'Moment across, dead')}
          {(kind === 'pad' || kind === 'strip') && field('MBl', 'Moment across, live')}
        </>)}

        {group('Soil and materials', <>
          {field('qa', 'Allowable bearing (kPa)')}
          {field('gamma', 'Soil weight (kN/m³)')}
          {field('depth', 'Founding depth (mm)')}
          {field('fc', 'Concrete (MPa)')}
          {field('fy', 'Steel (MPa)')}
        </>)}

        <button type="button" onClick={analyse} className="w-full rounded-full bg-sky-500 py-3 font-bold text-slate-950 transition-colors hover:bg-sky-400">
          Analyse and design
        </button>
        {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
      </div>

      <div className="min-w-0 space-y-6">
        <div className={CARD}>
          <FoundationView input={input} />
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
              <p className="text-xs text-amber-300">
                Settlement, sliding and overturning are not checked. Bar anchorage must be detailed separately.
                {two && ' Column moments are not included for two-column footings.'}
              </p>
            </div>

            <div className={`${CARD} overflow-x-auto`}>
              <h3 className="mb-3 text-center text-sm font-bold text-white">Bar schedule, {result.steelKg.toFixed(0)} kg</h3>
              <table className="w-full text-left text-xs">
                <thead className="text-slate-400">
                  <tr>
                    {['Bars', 'Number', 'Spacing (mm)', 'Length (mm)', 'Weight (kg)'].map((h) => (
                      <th key={h} className="py-1 font-semibold">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {result.schedule.map((b) => (
                    <tr key={b.place} className="border-t border-slate-800">
                      <td className="py-1">{b.place}, {b.size} mm</td>
                      <td>{b.count}</td>
                      <td>{b.spacing ?? '-'}</td>
                      <td>{b.length}</td>
                      <td>{b.kg.toFixed(1)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {result.links !== null && (
                <p className="mt-2 text-xs text-slate-300">Strap beam links required: {result.links} mm² per metre.</p>
              )}
            </div>

            <div className="text-center">
              <button type="button" onClick={downloadPdf} className="rounded-full border border-sky-500 px-6 py-2.5 text-sm font-bold text-sky-400 transition-colors hover:bg-sky-500 hover:text-slate-950">
                Download PDF
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}