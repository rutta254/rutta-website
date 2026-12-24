'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { CODES, type Code } from '@/lib/structural/beamDesign';
import { designFoundation, type FoundationInput, type Kind } from '@/lib/structural/foundation';

const KINDS: { id: Kind; label: string }[] = [
  { id: 'pad', label: 'Pad' },
  { id: 'strip', label: 'Strip' },
  { id: 'combined', label: 'Combined' },
  { id: 'trapezoidal', label: 'Trapezoidal' },
  { id: 'strap', label: 'Strap' },
];
const START: FoundationInput = {
  code: 'EC2', kind: 'pad', L: 2700, B: 2700, B2: 2700, L2: 2800, H: 650, cover: 50, bar: 16,
  cL: 400, cB: 400, edge: 300, spacing: 4500, strapB: 450, strapH: 800, qa: 220, gamma: 18, depth: 1500, fc: 30, fy: 500,
  Pd: 650, Pl: 350, MLd: 40, MLl: 20, MBd: 20, MBl: 10, P2d: 900, P2l: 450,
};
const SIZES: Record<Kind, Partial<FoundationInput>> = {
  pad: { L: 2700, B: 2700, H: 650, bar: 16, cB: 400, Pd: 650, Pl: 350 },
  strip: { B: 2200, H: 500, bar: 16, cB: 200, Pd: 200, Pl: 80 },
  combined: { L: 6000, B: 3200, H: 1000, bar: 25, cB: 400, Pd: 650, Pl: 350 },
  trapezoidal: { L: 6000, B: 2800, B2: 3600, H: 1000, bar: 25, cB: 400, Pd: 650, Pl: 350 },
  strap: { L: 2800, B: 2800, L2: 2900, B2: 2900, H: 700, bar: 20, cB: 400, Pd: 650, Pl: 350 },
};
type NumberKey = Exclude<keyof FoundationInput, 'code' | 'kind'>;
type Design = ReturnType<typeof designFoundation>;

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

// Smallest width and thickness that pass every check
function suggestSize(input: FoundationInput) {
  const ratio = input.B2 / input.B || 1;
  for (let B = 600; B <= 6000; B += 100) {
    for (let H = 300; H <= 1200; H += 50) {
      const next = { ...input, B, H, ...(input.kind === 'pad' ? { L: B } : {}), B2: Math.round((B * ratio) / 100) * 100 };
      try {
        if (designFoundation(next).pass) return next;
      } catch {
        // this size cannot be calculated
      }
    }
  }
  return null;
}

// Footing in 3D with its bars: red bottom, yellow top
function Model({ input, design }: { input: FoundationInput; design: Design }) {
  const mountRef = useRef<HTMLDivElement>(null);
  const key = JSON.stringify([input.kind, input.L, input.B, input.B2, input.L2, input.H, input.cover, input.cL, input.cB, input.edge, input.spacing, input.strapB, input.strapH, design.schedule.map((s) => s.spacing)]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    const m = (mm: number) => mm / 1000;
    const { kind } = input;
    const h = m(input.H);
    const c = m(input.cover);
    const length = kind === 'strip' ? 3 : m(input.L);
    const B = m(input.B);
    const x1 = m(input.edge);
    const x2 = x1 + m(input.spacing);
    const two = kind === 'combined' || kind === 'trapezoidal' || kind === 'strap';
    const total = kind === 'strap' ? x2 + m(input.L2) / 2 : length;
    if (total > 40 || B > 20) return;
    const size = Math.max(total, B, 2);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x020617);
    const camera = new THREE.PerspectiveCamera(35, mount.clientWidth / mount.clientHeight, 0.05, 500);
    camera.position.set(size * 0.8, size * 1.1, size * 1.5);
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
      mesh.position.set(x - total / 2, y, z);
      scene.add(mesh);
    };
    const box = (w: number, t: number, d: number, x: number, y: number, z: number, color: number, opacity = 1) =>
      add(new THREE.BoxGeometry(w, t, d), color, x, y, z, opacity);

    // Width of the footing at position x (changes only for trapezoidal)
    const widthAt = (x: number) => (kind === 'trapezoidal' ? B + ((m(input.B2) - B) * x) / length : B);
    if (kind === 'trapezoidal') {
      const outline = new THREE.Shape();
      outline.moveTo(0, -B / 2);
      outline.lineTo(length, -widthAt(length) / 2);
      outline.lineTo(length, widthAt(length) / 2);
      outline.lineTo(0, B / 2);
      outline.closePath();
      const slab = new THREE.ExtrudeGeometry(outline, { depth: h, bevelEnabled: false });
      slab.rotateX(-Math.PI / 2);
      add(slab, 0x94a3b8, 0, 0, 0, 0.18);
    } else {
      box(length, h, B, length / 2, h / 2, 0, 0x94a3b8, 0.18);
    }

    // Bars in one rectangle of footing, drawn a little thick so that they can be seen
    const t = Math.max(m(input.bar), size / 350);
    const spacingFor = (match: (place: string) => boolean) => (design.schedule.find((s) => match(s.place))?.spacing ?? 0) / 1000;
    const mesh = (start: number, len: number, width: (x: number) => number, sAlong: number, sAcross: number, y: number, color: number) => {
      if (sAlong) {
        const w = Math.min(width(start), width(start + len));
        for (let z = -w / 2 + c; z <= w / 2 - c; z += sAlong) box(len - 2 * c, t, t, start + len / 2, y, z, color);
      }
      if (sAcross) for (let x = start + c; x <= start + len - c; x += sAcross) box(t, t, width(x) - 2 * c, x, y + t, 0, color);
    };

    const bottom = c + t / 2;
    if (kind === 'strap') {
      const L2 = m(input.L2);
      const B2 = m(input.B2);
      box(L2, h, B2, x2, h / 2, 0, 0x94a3b8, 0.18);
      box(x2 - x1, m(input.strapH), m(input.strapB), (x1 + x2) / 2, h + m(input.strapH) / 2, 0, 0x0369a1, 0.4);
      const pads = [
        ['Pad 1', 0, length, B],
        ['Pad 2', x2 - L2 / 2, L2, B2],
      ] as const;
      pads.forEach(([name, start, len, width]) => {
        mesh(start, len, () => width, spacingFor((p) => p === `${name}: bottom bars along`), spacingFor((p) => p === `${name}: bottom bars across`), bottom, 0xf87171);
      });
      const n = design.schedule.find((s) => s.place === 'Strap top bars')?.count ?? 2;
      for (let j = 0; j < n; j++) {
        const z = -m(input.strapB) / 2 + c + (j * (m(input.strapB) - 2 * c)) / Math.max(1, n - 1);
        box(x2 - x1, t, t, (x1 + x2) / 2, h + m(input.strapH) - c, z, 0xfbbf24);
      }
    } else {
      const along = spacingFor((p) => p === 'Bottom bars along L' || p === 'Bottom bars along the length' || p === 'Distribution bars along the wall');
      const across = spacingFor((p) => p === 'Bottom bars along B' || p === 'Bottom bars across the width');
      mesh(0, length, widthAt, along, across, bottom, 0xf87171);
      mesh(0, length, widthAt, spacingFor((p) => p === 'Top bars along the length'), 0, h - c, 0xfbbf24);
    }

    const column = (x: number, base: number) => box(m(input.cL), 0.9, m(input.cB), x, base + 0.45, 0, 0x38bdf8, 0.7);
    if (kind === 'pad') column(length / 2, h);
    if (kind === 'strip') box(length, 0.9, m(input.cB), length / 2, h + 0.45, 0, 0x38bdf8, 0.7);
    if (two) [x1, x2].forEach((x) => column(x, kind === 'strap' ? h + m(input.strapH) : h));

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
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  return <div ref={mountRef} className="footing-model h-96 w-full overflow-hidden rounded-xl" />;
}

export default function FoundationDesignTool() {
  const [input, setInput] = useState<FoundationInput>(START);
  const [note, setNote] = useState('');
  const rootRef = useRef<HTMLDivElement>(null);

  // The design updates as you type
  let design: Design | null = null;
  let error = '';
  try {
    design = designFoundation(input);
  } catch (err) {
    error = err instanceof Error ? err.message : 'Check the inputs';
  }

  const { kind } = input;
  const two = kind === 'combined' || kind === 'trapezoidal' || kind === 'strap';
  const set = (change: Partial<FoundationInput>) => {
    setNote('');
    setInput((old) => ({ ...old, ...change }));
  };
  const field = (name: NumberKey, label: string) => <NumberField label={label} value={input[name]} onChange={(n) => set({ [name]: n })} />;
  const group = (title: string, children: React.ReactNode) => (
    <div className="space-y-3 border-t border-slate-800 pt-4">
      <h3 className="text-sm font-bold text-white">{title}</h3>
      <div className="grid grid-cols-2 gap-2">{children}</div>
    </div>
  );

  const suggest = () => {
    const next = suggestSize(input);
    if (next) setInput(next);
    setNote(next ? `Width ${next.B} mm and thickness ${next.H} mm set.` : 'No size passes. Check the loads, soil, lengths and bar size.');
  };

  const downloadPdf = () => {
    if (!design) return;
    const doc = new jsPDF();
    doc.setFontSize(14);
    doc.text('Haya Structures: foundation design', 14, 16);
    doc.setFontSize(9);
    doc.text(`${CODES[input.code].name}, ${KINDS.find((k) => k.id === kind)!.label} footing, ${new Date().toLocaleDateString()}`, 14, 22);
    autoTable(doc, {
      startY: 26,
      head: [['Input', 'Value']],
      body: [
        ['Footing', `${kind === 'strip' ? '' : `length ${input.L}, `}width ${input.B}, thickness ${input.H} mm`],
        ...(kind === 'trapezoidal' ? [['Width at column 2 end', `${input.B2} mm`]] : []),
        ...(kind === 'strap' ? [['Pad 2, strap', `${input.L2} x ${input.B2} mm, ${input.strapB} x ${input.strapH} mm`]] : []),
        ['Column 1 dead, live', `${input.Pd}, ${input.Pl} kN`],
        ...(two ? [['Column 2 dead, live', `${input.P2d}, ${input.P2l} kN`], ['Edge distance, spacing', `${input.edge}, ${input.spacing} mm`]] : []),
        ['Allowable bearing, founding depth', `${input.qa} kPa, ${input.depth} mm`],
        ['Concrete, steel, cover', `${input.fc} MPa, ${input.fy} MPa, ${input.cover} mm`],
      ],
    });
    const plain = (t: string) => t.replace(/²/g, '2');
    autoTable(doc, {
      head: [['Check', 'Value', 'Limit', 'Result']],
      body: design.checks.map((c) => [c.name, plain(`${c.demand} ${c.unit}`), plain(`${c.limit} ${c.unit}`), c.pass ? 'Pass' : 'Fail']),
    });
    autoTable(doc, {
      head: [['Bars', 'Size mm', 'Number', 'Spacing mm', 'Length mm', 'Weight kg']],
      body: design.schedule.map((b) => [b.place, b.size, b.count, b.spacing ?? '-', b.length, b.kg.toFixed(1)]),
    });
    let y = (doc as any).lastAutoTable.finalY + 8;
    if (design.links !== null) {
      doc.text(`Strap beam links required: ${design.links} mm2 per metre`, 14, y);
      y += 8;
    }
    const canvas = rootRef.current?.querySelector<HTMLCanvasElement>('.footing-model canvas');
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
    doc.save('Haya_foundation_design.pdf');
  };

  return (
    <div ref={rootRef} className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap justify-center gap-2">
        {(Object.keys(CODES) as Code[]).map((id) => (
          <button key={id} type="button" aria-pressed={input.code === id} onClick={() => set({ code: id })} className={pill(input.code === id)}>
            {CODES[id].name}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[340px_1fr]">
        <div className={`${CARD} space-y-4 self-start`}>
          <h3 className="text-sm font-bold text-white">Footing type</h3>
          <div className="flex flex-wrap gap-2">
            {KINDS.map((k) => (
              <button key={k.id} type="button" onClick={() => set({ ...SIZES[k.id], kind: k.id })} className={pill(kind === k.id)}>
                {k.label}
              </button>
            ))}
          </div>

          {group(kind === 'strip' ? '1. Loads per metre of wall' : '1. Loads (unfactored)', <>
            {field('Pd', two ? 'Column 1 dead (kN)' : 'Dead (kN)')}
            {field('Pl', two ? 'Column 1 live (kN)' : 'Live (kN)')}
            {two && field('P2d', 'Column 2 dead (kN)')}
            {two && field('P2l', 'Column 2 live (kN)')}
            {kind === 'pad' && field('MLd', 'Moment along, dead')}
            {kind === 'pad' && field('MLl', 'Moment along, live')}
            {!two && field('MBd', 'Moment across, dead')}
            {!two && field('MBl', 'Moment across, live')}
          </>)}

          {group('2. Soil', <>
            {field('qa', 'Allowable bearing (kPa)')}
            {field('gamma', 'Soil weight (kN/m³)')}
            {field('depth', 'Founding depth (mm)')}
          </>)}

          {group('3. Sizes (mm)', <>
            {kind !== 'strip' && field('L', kind === 'strap' ? 'Pad 1 length' : 'Length')}
            {field('B', kind === 'strap' ? 'Pad 1 width' : 'Width')}
            {kind === 'trapezoidal' && field('B2', 'Width at column 2')}
            {kind === 'strap' && field('L2', 'Pad 2 length')}
            {kind === 'strap' && field('B2', 'Pad 2 width')}
            {kind === 'strap' && field('strapB', 'Strap width')}
            {kind === 'strap' && field('strapH', 'Strap depth')}
            {field('H', 'Thickness')}
            {kind !== 'strip' && field('cL', 'Column along')}
            {field('cB', kind === 'strip' ? 'Wall thickness' : 'Column across')}
            {two && field('edge', 'End to column 1')}
            {two && field('spacing', 'Column spacing')}
          </>)}
          <button type="button" onClick={suggest} className="w-full rounded-full border border-sky-500 py-2 text-sm font-bold text-sky-400 hover:bg-sky-500 hover:text-slate-950">
            Suggest width and thickness
          </button>
          {note && <p className="text-xs text-slate-300">{note}</p>}

          {group('4. Materials', <>
            {field('fc', CODES[input.code].cube ? 'Cube (MPa)' : 'Cylinder (MPa)')}
            {field('fy', 'Steel (MPa)')}
            {field('bar', 'Bar (mm)')}
            {field('cover', 'Cover (mm)')}
          </>)}
        </div>

        <div className="min-w-0 space-y-6">
          {error && <p role="alert" className={`${CARD} text-sm text-red-400`}>{error}</p>}
          {design && (
            <>
              <div className={CARD}>
                <Model input={input} design={design} />
                <p className="mt-2 text-center text-xs text-slate-500">Red: bottom bars. Yellow: top bars. Schematic. Drag to rotate.</p>
              </div>

              <div className={`${CARD} space-y-3`}>
                <p className={`text-center text-lg font-extrabold ${design.pass ? 'text-emerald-400' : 'text-red-400'}`}>
                  {design.pass ? 'All checks pass' : 'Change the footing'}
                </p>
                {design.checks.map((c) => (
                  <div key={c.name} className="flex justify-between gap-3 border-b border-slate-800 pb-2 text-sm">
                    <span className="text-slate-400">{c.name}</span>
                    <span className={c.pass ? 'text-emerald-400' : 'text-red-400'}>
                      {c.demand} of {c.limit} {c.unit}
                    </span>
                  </div>
                ))}
              </div>

              <div className={`${CARD} space-y-2`}>
                <h3 className="text-center text-sm font-bold text-white">Bars to provide, {design.steelKg.toFixed(0)} kg</h3>
                {design.schedule.map((b) => (
                  <div key={b.place} className="flex flex-wrap justify-between gap-2 border-b border-slate-800 pb-2 text-sm">
                    <span className="text-slate-400">{b.place}</span>
                    <span className="font-bold text-white">
                      {b.count} no. {b.size} mm{b.spacing ? ` at ${b.spacing} mm` : ''}, {b.length} mm long
                    </span>
                  </div>
                ))}
                {design.links !== null && <p className="text-sm text-slate-300">Strap beam links: {design.links} mm² per metre.</p>}
                <p className="text-xs text-slate-500">Settlement, sliding, overturning and bar anchorage are not checked.</p>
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