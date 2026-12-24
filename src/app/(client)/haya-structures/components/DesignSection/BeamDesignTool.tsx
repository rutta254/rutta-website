'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { CODES, designBeam, suggestDepth, type BeamInput, type Code, type Support } from '@/lib/structural/beamDesign';

const SUPPORTS: { id: Support; label: string }[] = [
  { id: 'simple', label: 'Simply supported' },
  { id: 'fixed', label: 'Fixed both ends' },
  { id: 'cantilever', label: 'Cantilever' },
];
const START: BeamInput = {
  code: 'EC2', support: 'simple', span: 6, dead: 15, live: 10,
  b: 300, h: 500, cover: 30, fc: 30, fy: 500, bar: 16, link: 8,
};
type NumberKey = Exclude<keyof BeamInput, 'code' | 'support'>;
type Design = ReturnType<typeof designBeam>;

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

// Bar positions across the width, measured from the centre
function across(count: number, b: number, edge: number) {
  return Array.from({ length: count }, (_, n) => -b / 2 + edge + (n * (b - 2 * edge)) / (count - 1));
}

function layers(input: BeamInput, design: Design) {
  const find = (side: string) => design.steel.find((s) => s.where.startsWith(side))?.count ?? 2; // 2 = hanger bars
  return { top: find('Top'), bottom: find('Bottom') };
}

// 3D reinforcement cage inside see-through concrete
function Cage({ input, design }: { input: BeamInput; design: Design }) {
  const mountRef = useRef<HTMLDivElement>(null);
  const key = JSON.stringify([input.support, input.span, input.b, input.h, input.cover, input.bar, input.link, design.spacing, design.steel.map((s) => s.count)]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    const L = input.span;
    const b = input.b / 1000;
    const h = input.h / 1000;
    const c = input.cover / 1000;
    const link = input.link / 1000;
    const bar = input.bar / 1000;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x020617);
    const camera = new THREE.PerspectiveCamera(35, mount.clientWidth / mount.clientHeight, 0.05, 500);
    camera.position.set(L * 0.55, L * 0.3, L * 0.85);
    const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    mount.appendChild(renderer.domElement);
    scene.add(new THREE.AmbientLight(0xffffff, 1.1));
    const sun = new THREE.DirectionalLight(0xffffff, 1.4);
    sun.position.set(3, 6, 5);
    scene.add(sun);

    const add = (w: number, t: number, depth: number, x: number, y: number, z: number, color: number, opacity = 1) => {
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(w, t, depth),
        new THREE.MeshStandardMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity === 1 })
      );
      mesh.position.set(x, y, z);
      scene.add(mesh);
    };

    add(L, h, b, 0, 0, 0, 0x94a3b8, 0.18);

    const edge = c + link + bar / 2;
    const count = layers(input, design);
    across(count.bottom, b, edge).forEach((z) => add(L - 2 * c, bar, bar, 0, -h / 2 + edge, z, 0xf87171));
    across(count.top, b, edge).forEach((z) => add(L - 2 * c, bar, bar, 0, h / 2 - edge, z, 0xfbbf24));

    const inner = { y: h / 2 - c - link / 2, z: b / 2 - c - link / 2 };
    for (let x = -L / 2 + c; x <= L / 2 - c; x += design.spacing / 1000) {
      [-inner.y, inner.y].forEach((y) => add(link, link, 2 * inner.z, x, y, 0, 0x38bdf8));
      [-inner.z, inner.z].forEach((z) => add(link, 2 * inner.y, link, x, 0, z, 0x38bdf8));
    }

    const ends = input.support === 'cantilever' ? [-L / 2] : [-L / 2, L / 2];
    ends.forEach((x) => {
      if (input.support === 'simple') add(0.25, 0.25, b * 1.4, x, -h / 2 - 0.125, 0, 0x475569);
      else add(0.15, h * 2, b * 1.8, x, 0, 0, 0x475569);
    });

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

  return <div ref={mountRef} className="beam-cage h-80 w-full overflow-hidden rounded-xl" />;
}

// Side view with load and links, then the cross-section
function Drawings({ input, design }: { input: BeamInput; design: Design }) {
  const scale = 560 / input.span; // px per metre
  const height = Math.min(110, Math.max(36, (input.h / 1000) * scale));
  const top = 60;
  const links = Array.from({ length: design.linkCount }, (_, n) => 30 + (n * design.spacing * scale) / 1000).filter((x) => x <= 590);
  const count = layers(input, design);
  const edge = input.cover + input.link + input.bar / 2;
  const { b, h } = input;
  const pad = Math.max(b, h) * 0.22;

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-[1fr_220px]">
      <svg viewBox="0 0 620 240" className="w-full" role="img" aria-label="Side view of the beam">
        <text x="310" y="14" fill="#e2e8f0" fontSize="13" textAnchor="middle">
          Factored load {design.w.toFixed(1)} kN/m
        </text>
        <line x1="30" y1="24" x2="590" y2="24" stroke="#f472b6" strokeWidth="2" />
        {Array.from({ length: 15 }, (_, n) => 30 + n * 40).map((x) => (
          <path key={x} d={`M${x} 24 V${top - 4} m-4 -7 l4 7 l4 -7`} fill="none" stroke="#f472b6" />
        ))}
        <rect x="30" y={top} width="560" height={height} fill="#334155" stroke="#94a3b8" />
        {links.map((x) => (
          <line key={x} x1={x} x2={x} y1={top + 5} y2={top + height - 5} stroke="#38bdf8" />
        ))}
        <line x1="34" x2="586" y1={top + 8} y2={top + 8} stroke="#fbbf24" strokeWidth="3" />
        <line x1="34" x2="586" y1={top + height - 8} y2={top + height - 8} stroke="#f87171" strokeWidth="3" />
        {input.support === 'simple' ? (
          [30, 590].map((x) => <path key={x} d={`M${x} ${top + height} l-12 20 h24 z`} fill="#94a3b8" />)
        ) : (
          (input.support === 'fixed' ? [18, 590] : [18]).map((x) => (
            <rect key={x} x={x} y={top - 20} width="12" height={height + 40} fill="#64748b" />
          ))
        )}
        <text x="310" y={top + height + 38} fill="#94a3b8" fontSize="13" textAnchor="middle">
          Span {input.span} m, links at {design.spacing} mm
        </text>
      </svg>

      <svg viewBox={`${-b / 2 - pad} ${-h / 2 - pad} ${b + 2 * pad} ${h + 2 * pad}`} className="h-64 w-full" role="img" aria-label="Cross-section of the beam">
        <rect x={-b / 2} y={-h / 2} width={b} height={h} fill="#334155" stroke="#94a3b8" strokeWidth={h / 150} />
        <rect
          x={-b / 2 + input.cover + input.link / 2}
          y={-h / 2 + input.cover + input.link / 2}
          width={b - 2 * input.cover - input.link}
          height={h - 2 * input.cover - input.link}
          rx={input.link * 2}
          fill="none"
          stroke="#38bdf8"
          strokeWidth={input.link}
        />
        {across(count.top, b, edge).map((x) => (
          <circle key={x} cx={x} cy={-h / 2 + edge} r={input.bar / 2} fill="#fbbf24" />
        ))}
        {across(count.bottom, b, edge).map((x) => (
          <circle key={x} cx={x} cy={h / 2 - edge} r={input.bar / 2} fill="#f87171" />
        ))}
        <text x="0" y={h / 2 + pad * 0.75} fill="#e2e8f0" fontSize={h / 17} textAnchor="middle">
          {b} × {h} mm
        </text>
      </svg>
    </div>
  );
}

export default function BeamDesignTool() {
  const [input, setInput] = useState<BeamInput>(START);
  const [note, setNote] = useState('');
  const rootRef = useRef<HTMLDivElement>(null);

  // The design updates as you type
  let design: Design | null = null;
  let error = '';
  try {
    design = designBeam(input);
  } catch (err) {
    error = err instanceof Error ? err.message : 'Check the inputs';
  }

  const set = (name: keyof BeamInput, value: unknown) => {
    setNote('');
    setInput((old) => ({ ...old, [name]: value }));
  };
  const field = (name: NumberKey, label: string) => <NumberField label={label} value={input[name]} onChange={(n) => set(name, n)} />;
  const shallow = design !== null && input.h < design.minDepth;
  const works = design !== null && design.problems.length === 0;

  const suggest = () => {
    const h = suggestDepth(input);
    if (h) setInput((old) => ({ ...old, h }));
    setNote(h ? `Depth set to ${h} mm.` : 'No depth up to 1500 mm works. Try a wider beam or larger bars.');
  };

  const rows = design
    ? [
        ...design.steel.map((s) => [s.where, `${s.count} no. ${input.bar} mm`, `M = ${s.moment.toFixed(1)} kNm, needs ${s.area.toFixed(0)} mm²`]),
        ['Links', `${input.link} mm at ${design.spacing} mm`, `V = ${design.V.toFixed(1)} kN`],
        ['Quantities', `${design.concrete.toFixed(2)} m³ concrete`, `about ${design.steelKg.toFixed(0)} kg steel`],
      ]
    : [];

  const downloadPdf = () => {
    if (!design) return;
    const doc = new jsPDF();
    doc.setFontSize(14);
    doc.text('Haya Structures: beam design', 14, 16);
    doc.setFontSize(9);
    doc.text(`${CODES[input.code].name}, ${SUPPORTS.find((s) => s.id === input.support)!.label}, ${new Date().toLocaleDateString()}`, 14, 22);
    autoTable(doc, {
      startY: 26,
      head: [['Input', 'Value']],
      body: [
        ['Span, section', `${input.span} m, ${input.b} x ${input.h} mm`],
        ['Dead (excluding self-weight), live', `${input.dead}, ${input.live} kN/m`],
        ['Concrete, steel, cover', `${input.fc} MPa, ${input.fy} MPa, ${input.cover} mm`],
      ],
    });
    autoTable(doc, { head: [['Item', 'Provide', 'Basis']], body: rows.map((r) => r.map((t) => t.replace(/²/g, '2').replace(/³/g, '3'))) });
    const notes = [...design.problems, ...(shallow ? ['Depth is below the span/depth guide: check deflection.'] : [])];
    autoTable(doc, { head: [['Result']], body: notes.length ? notes.map((n) => [n]) : [['Strength checks pass']] });
    const canvas = rootRef.current?.querySelector<HTMLCanvasElement>('.beam-cage canvas');
    let y = (doc as any).lastAutoTable.finalY + 8;
    if (canvas) {
      const height = (182 * canvas.height) / canvas.width;
      if (y + height > 265) {
        doc.addPage();
        y = 16;
      }
      doc.addImage(canvas.toDataURL('image/png'), 'PNG', 14, y, 182, height);
      y += height + 10;
    }
    doc.text('Checked by: ______________________', 14, y);
    doc.text('Signature and date: ______________________', 110, y);
    doc.save('Haya_beam_design.pdf');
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
            <h3 className="text-sm font-bold text-white">1. Span and loads</h3>
            <div className="flex flex-wrap gap-2">
              {SUPPORTS.map((s) => (
                <button key={s.id} type="button" onClick={() => set('support', s.id)} className={pill(input.support === s.id)}>
                  {s.label}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-3 gap-2">
              {field('span', 'Span (m)')}
              {field('dead', 'Dead (kN/m)')}
              {field('live', 'Live (kN/m)')}
            </div>
            <p className="text-xs text-slate-500">Unfactored loads. Self-weight and load factors are added for you.</p>
          </div>

          <div className="space-y-3 border-t border-slate-800 pt-4">
            <h3 className="text-sm font-bold text-white">2. Section</h3>
            <div className="grid grid-cols-3 gap-2">
              {field('b', 'Width (mm)')}
              {field('h', 'Depth (mm)')}
              {field('cover', 'Cover (mm)')}
            </div>
            <button type="button" onClick={suggest} className="w-full rounded-full border border-sky-500 py-2 text-sm font-bold text-sky-400 hover:bg-sky-500 hover:text-slate-950">
              Suggest a depth
            </button>
            {note && <p className="text-xs text-slate-300">{note}</p>}
          </div>

          <div className="space-y-3 border-t border-slate-800 pt-4">
            <h3 className="text-sm font-bold text-white">3. Materials and bars</h3>
            <div className="grid grid-cols-2 gap-2">
              {field('fc', CODES[input.code].cube ? 'Cube strength (MPa)' : 'Cylinder strength (MPa)')}
              {field('fy', 'Steel (MPa)')}
              {field('bar', 'Main bar (mm)')}
              {field('link', 'Link bar (mm)')}
            </div>
          </div>
        </div>

        <div className="min-w-0 space-y-6">
          {error && <p role="alert" className={`${CARD} text-sm text-red-400`}>{error}</p>}
          {design && (
            <>
              <div className={CARD}>
                <Cage input={input} design={design} />
                <p className="mt-2 text-center text-xs text-slate-500">Red: bottom bars. Yellow: top bars. Blue: links. Drag to rotate.</p>
              </div>
              <div className={CARD}>
                <Drawings input={input} design={design} />
              </div>
              <div className={`${CARD} space-y-3`}>
                <p className={`text-center text-lg font-extrabold ${works ? 'text-emerald-400' : 'text-red-400'}`}>
                  {works ? 'Strength checks pass' : 'Change the section'}
                </p>
                {design.problems.map((p) => (
                  <p key={p} className="text-sm text-red-400">{p}</p>
                ))}
                {shallow && (
                  <p className="text-sm text-amber-300">
                    Depth is below the span/depth guide of {design.minDepth.toFixed(0)} mm. Check deflection.
                  </p>
                )}
                {works &&
                  rows.map(([item, provide, basis]) => (
                    <div key={item} className="flex flex-wrap justify-between gap-2 border-b border-slate-800 pb-2 text-sm">
                      <span className="text-slate-400">{item}</span>
                      <span className="font-bold text-white">{provide}</span>
                      <span className="w-full text-xs text-slate-500">{basis}</span>
                    </div>
                  ))}
                <p className="text-xs text-slate-500">Cracking, anchorage and bar curtailment are not designed. Drawings are schematic.</p>
                <div className="text-center">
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