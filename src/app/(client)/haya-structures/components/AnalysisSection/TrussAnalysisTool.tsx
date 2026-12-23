'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { analyseTruss, buildTruss, is3D, sectionProps, type TrussInput } from '@/lib/structural/truss';

const OPTIONS = {
  code: [['AISC360', 'AISC 360'], ['EC3', 'Eurocode 3'], ['BS5950', 'BS 5950']],
  shape: [
    ['pratt', 'Flat Pratt'], ['howe', 'Flat Howe'], ['warren', 'Warren'], ['pitched_pratt', 'Pitched Pratt'],
    ['pitched_howe', 'Pitched Howe'], ['fink', 'Fink'], ['king_post', 'King post'], ['queen_post', 'Queen post'],
    ['scissors', 'Scissors'], ['bowstring', 'Bowstring'], ['space_grid', '3D space grid'],
    ['triangular_prism', '3D triangular truss'], ['dome', '3D dome'],
  ],
  section: [['RHS', 'Rectangular hollow'], ['CHS', 'Circular hollow'], ['IBEAM', 'I section'], ['ANGLE', 'Angle']],
};

const START: TrussInput = {
  code: 'AISC360', shape: 'pratt', span: 18, height: 2.5, width: 6, bays: 6, baysY: 3,
  topLoad: 8.5, bottomLoad: 2, areaLoad: 2, selfWeight: true,
  section: 'RHS', b: 100, h: 100, t: 5, tw: 5, fy: 355, nodeLoads: {},
};
type ChoiceKey = 'code' | 'shape' | 'section';
type NumberKey = 'span' | 'height' | 'width' | 'bays' | 'baysY' | 'topLoad' | 'bottomLoad' | 'areaLoad' | 'b' | 'h' | 't' | 'tw' | 'fy';

const FIELD =
  'mt-1 w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-sky-400 focus:outline-none';
const CARD = 'rounded-2xl border border-slate-800 bg-slate-900/70 p-5';
const OUTLINE =
  'rounded-full border border-sky-500 px-5 py-2 text-sm font-bold text-sky-400 transition-colors hover:bg-sky-500 hover:text-slate-950 disabled:opacity-40';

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

type Result = ReturnType<typeof analyseTruss>;

// Blue is tension, green is compression, red is failing
function TrussView({ input, result, deflected }: { input: TrussInput; result: Result | null; deflected: boolean }) {
  const mountRef = useRef<HTMLDivElement>(null);
  const geometry = JSON.stringify([input.shape, input.span, input.height, input.width, input.bays, input.baysY]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    let model: ReturnType<typeof buildTruss>;
    try {
      model = result ?? buildTruss(input);
    } catch {
      return;
    }

    const scale = deflected && result && result.deflection > 0 ? (input.span * 0.05) / (result.deflection / 1000) : 0;
    const points = model.nodes.map((n, i) => {
      const move = result?.moves[i] ?? [0, 0, 0];
      return new THREE.Vector3(n.x + move[0] * scale, n.y + move[1] * scale, n.z + move[2] * scale);
    });
    const box = new THREE.Box3().setFromPoints(points);
    const centre = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3()).length();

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

    const radius = size * 0.003;
    const add = (shape: THREE.BufferGeometry, color: number, position: THREE.Vector3) => {
      const mesh = new THREE.Mesh(shape, new THREE.MeshStandardMaterial({ color }));
      mesh.position.copy(position);
      scene.add(mesh);
      return mesh;
    };

    model.members.forEach(([a, b], i) => {
      const force = result?.forces[i];
      const color = !force ? 0x94a3b8 : !force.pass ? 0xef4444 : force.force >= 0 ? 0x38bdf8 : 0x34d399;
      const direction = points[b].clone().sub(points[a]);
      const mesh = add(
        new THREE.CylinderGeometry(radius, radius, direction.length(), 6),
        color,
        points[a].clone().add(points[b]).multiplyScalar(0.5)
      );
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
    });

    model.nodes.forEach((n, i) => {
      add(new THREE.SphereGeometry(radius * 2, 10, 10), n.fix[1] ? 0x10b981 : 0xf59e0b, points[i]);
      if (model.nodes.length > 40) return; // labels would be unreadable
      const canvas = document.createElement('canvas');
      canvas.width = 64;
      canvas.height = 32;
      const context = canvas.getContext('2d')!;
      context.fillStyle = '#e2e8f0';
      context.font = 'bold 24px sans-serif';
      context.textAlign = 'center';
      context.fillText(String(i + 1), 32, 24);
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas), depthTest: false }));
      sprite.scale.set(size * 0.05, size * 0.025, 1);
      sprite.position.copy(points[i]).add(new THREE.Vector3(0, size * 0.02, 0));
      scene.add(sprite);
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
        if (o instanceof THREE.Sprite) {
          o.material.map?.dispose();
          o.material.dispose();
        }
      });
      renderer.dispose();
      renderer.forceContextLoss();
      mount.removeChild(renderer.domElement);
    };
  }, [geometry, result, deflected]); // eslint-disable-line react-hooks/exhaustive-deps

  return <div ref={mountRef} id="truss-view" className="h-80 w-full overflow-hidden rounded-xl" />;
}

export default function TrussAnalysisTool() {
  const [input, setInput] = useState<TrussInput>(START);
  const [solved, setSolved] = useState<{ key: string; data: Result } | null>(null);
  const [error, setError] = useState('');
  const [deflected, setDeflected] = useState(false);
  const [point, setPoint] = useState({ node: 1, x: 0, y: -10, z: 0 });
  const [sweep, setSweep] = useState<{ key: string; rows: { bays: number; kg: number; ratio: number; deflection: number; pass: boolean }[] } | null>(null);

  const key = JSON.stringify(input);
  const result = solved?.key === key ? solved.data : null;
  const rows = sweep?.key === key ? sweep.rows : [];
  const three = is3D(input.shape);
  const fixedShape = ['fink', 'king_post', 'queen_post'].includes(input.shape);
  const pointLoads = Object.entries(input.nodeLoads);

  // Changing the shape or number of bays renumbers the joints, so point loads are cleared
  const set = (name: keyof TrussInput, value: unknown) =>
    setInput((old) => ({ ...old, [name]: value, ...(['shape', 'bays', 'baysY'].includes(name) ? { nodeLoads: {} } : {}) }));

  const field = (name: NumberKey, label: string) => <NumberField label={label} value={input[name]} onChange={(n) => set(name, n)} />;
  const select = (label: string, name: ChoiceKey) => (
    <label className="block text-xs text-slate-400">
      {label}
      <select value={input[name]} onChange={(e) => set(name, e.target.value)} className={FIELD}>
        {OPTIONS[name].map(([id, title]) => (
          <option key={id} value={id}>{title}</option>
        ))}
      </select>
    </label>
  );

  const analyse = () => {
    try {
      setSolved({ key, data: analyseTruss(input) });
      setError('');
    } catch (err) {
      setSolved(null);
      setError(err instanceof Error ? err.message : 'Analysis failed');
    }
  };

  const compareBays = () => {
    const found = [];
    for (let bays = 4; bays <= 16; bays++) {
      try {
        const r = analyseTruss({ ...input, bays, nodeLoads: {} });
        found.push({ bays, kg: r.weightKg, ratio: r.maxRatio, deflection: r.deflection, pass: r.pass });
      } catch {
        // this bay count does not suit the shape
      }
    }
    setSweep({ key, rows: found });
    setError(found.length ? '' : 'No bay count works with these inputs.');
  };
  const lightest = rows.filter((r) => r.pass).sort((a, b) => a.kg - b.kg)[0];

  const limit = (input.span * 1000) / 360;

  const downloadPdf = () => {
    if (!result) return;
    const doc = new jsPDF();
    const props = sectionProps(input);
    doc.setFontSize(14);
    doc.text('Haya Structures: truss calculation', 14, 16);
    doc.setFontSize(9);
    doc.text(
      `${OPTIONS.shape.find(([id]) => id === input.shape)![1]}, ${OPTIONS.code.find(([id]) => id === input.code)![1]}, ${new Date().toLocaleDateString()}`,
      14, 22
    );
    autoTable(doc, {
      startY: 26,
      head: [['Item', 'Value']],
      body: [
        ['Span, height', `${input.span} m, ${input.height} m`],
        ...(three ? [['Area load', `${input.areaLoad} kN/m2`]] : [['Top, bottom chord load', `${input.topLoad}, ${input.bottomLoad} kN/m`]]),
        ['Point loads', pointLoads.map(([n, f]) => `joint ${n}: ${f.x}, ${f.y}, ${f.z} kN`).join('; ') || 'none'],
        ['Self-weight', input.selfWeight ? 'included' : 'not included'],
        ['Section', `${input.section} ${input.b} x ${input.h} x ${input.t} mm, A = ${props.area.toFixed(0)} mm2, r = ${props.r.toFixed(1)} mm, fy = ${input.fy} MPa`],
        ['Steel weight', `${result.weightKg.toFixed(0)} kg`],
        ['Deflection at factored load', `${result.deflection.toFixed(1)} mm (span/360 = ${limit.toFixed(1)} mm)`],
        ['Result', result.pass ? 'All members pass' : 'Some members fail'],
      ],
    });
    autoTable(doc, {
      head: [['Member', 'Joints', 'Length m', 'Force kN (+ tension)', 'Capacity kN', 'Slenderness', 'Ratio', 'Result']],
      body: result.forces.map((f) => [
        f.id, `${f.from}-${f.to}`, f.length.toFixed(2), f.force.toFixed(1), f.capacity.toFixed(1),
        f.slenderness.toFixed(0), f.ratio.toFixed(2), f.pass ? 'Pass' : 'Fail',
      ]),
      styles: { fontSize: 8 },
    });
    autoTable(doc, {
      head: [['Support joint', 'Rx kN', 'Ry kN', 'Rz kN']],
      body: result.reactions.map((r) => [r.node, r.x.toFixed(1), r.y.toFixed(1), r.z.toFixed(1)]),
    });

    let y = (doc as any).lastAutoTable.finalY + 12;
    if (y > 270) {
      doc.addPage();
      y = 20;
    }
    doc.text('Checked by: ______________________', 14, y);
    doc.text('Signature and date: ______________________', 110, y);

    const canvas = document.querySelector<HTMLCanvasElement>('#truss-view canvas');
    if (canvas) {
      doc.addPage();
      doc.addImage(canvas.toDataURL('image/png'), 'PNG', 14, 14, 182, (182 * canvas.height) / canvas.width);
    }
    doc.save('Haya_truss_calculation.pdf');
  };

  return (
    <div className="mx-auto grid max-w-6xl grid-cols-1 gap-6 lg:grid-cols-[360px_1fr]">
      <div className={`${CARD} space-y-4 self-start`}>
        {select('Design code', 'code')}
        {select('Truss shape', 'shape')}

        <div className="grid grid-cols-2 gap-3">
          {field('span', input.shape === 'dome' ? 'Diameter (m)' : 'Span (m)')}
          {field('height', 'Height (m)')}
          {three && input.shape !== 'dome' && field('width', 'Width (m)')}
          {!fixedShape && field('bays', input.shape === 'dome' ? 'Segments' : 'Bays along span')}
          {input.shape === 'space_grid' && field('baysY', 'Bays across')}
          {input.shape === 'dome' && field('baysY', 'Rings')}
        </div>

        <div className="grid grid-cols-2 gap-3 border-t border-slate-800 pt-4">
          {!three && field('topLoad', 'Top chord load (kN/m)')}
          {!three && field('bottomLoad', 'Bottom chord load (kN/m)')}
          {three && field('areaLoad', 'Roof load (kN/m²)')}
          <label className="flex items-center gap-2 text-xs text-slate-400">
            <input type="checkbox" checked={input.selfWeight} onChange={(e) => set('selfWeight', e.target.checked)} />
            Add self-weight
          </label>
        </div>
        <p className="text-xs text-slate-500">Enter factored loads. Downward loads here are positive.</p>

        <details className="rounded-xl border border-slate-800 p-3">
          <summary className="cursor-pointer text-sm font-bold text-white">Point loads ({pointLoads.length})</summary>
          <p className="mt-2 text-xs text-slate-500">Upward and rightward are positive, so a downward load is negative.</p>
          <div className="mt-2 grid grid-cols-4 gap-2">
            {(['node', 'x', 'y', 'z'] as const).map((name) => (
              <NumberField
                key={name}
                label={name === 'node' ? 'Joint' : `${name.toUpperCase()} (kN)`}
                value={point[name]}
                onChange={(n) => setPoint((old) => ({ ...old, [name]: n }))}
              />
            ))}
          </div>
          <div className="mt-3 flex justify-between text-sm font-semibold">
            <button
              type="button"
              className="text-sky-400"
              onClick={() => set('nodeLoads', { ...input.nodeLoads, [point.node]: { x: point.x || 0, y: point.y || 0, z: point.z || 0 } })}
            >
              Add load
            </button>
            {pointLoads.length > 0 && (
              <button type="button" className="text-slate-400 hover:text-red-400" onClick={() => set('nodeLoads', {})}>
                Clear all
              </button>
            )}
          </div>
          <ul className="mt-2 space-y-1 text-xs text-slate-300">
            {pointLoads.map(([n, f]) => (
              <li key={n}>Joint {n}: {f.x}, {f.y}, {f.z} kN</li>
            ))}
          </ul>
        </details>

        <div className="space-y-3 border-t border-slate-800 pt-4">
          {select('Member section (all members)', 'section')}
          <div className="grid grid-cols-2 gap-3">
            {input.section !== 'CHS' && field('b', 'Width b (mm)')}
            {field('h', input.section === 'CHS' ? 'Diameter (mm)' : 'Depth h (mm)')}
            {field('t', input.section === 'IBEAM' ? 'Flange thickness (mm)' : 'Thickness (mm)')}
            {input.section === 'IBEAM' && field('tw', 'Web thickness (mm)')}
            {field('fy', 'Steel strength (MPa)')}
          </div>
        </div>

        <button type="button" onClick={analyse} className="w-full rounded-full bg-sky-500 py-3 font-bold text-slate-950 transition-colors hover:bg-sky-400">
          Analyse truss
        </button>
        {!fixedShape && (
          <button type="button" onClick={compareBays} className={`${OUTLINE} w-full`}>
            Compare 4 to 16 bays
          </button>
        )}
        {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
      </div>

      <div className="min-w-0 space-y-6">
        <div className={CARD}>
          <TrussView input={input} result={result} deflected={deflected} />
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <span>Blue: tension. Green: compression. Red: fails.</span>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={deflected} onChange={(e) => setDeflected(e.target.checked)} />
              Show bent shape (exaggerated)
            </label>
          </div>
        </div>

        {rows.length > 0 && (
          <div className={`${CARD} space-y-2`}>
            <h3 className="text-center text-sm font-bold text-white">Bay comparison (without point loads)</h3>
            {rows.map((r) => (
              <button
                key={r.bays}
                type="button"
                onClick={() => set('bays', r.bays)}
                className={`flex w-full justify-between rounded-lg border px-3 py-1.5 text-sm ${
                  r === lightest ? 'border-emerald-400' : 'border-slate-800'
                }`}
              >
                <span>{r.bays} bays{r === lightest ? ', lightest that passes' : ''}</span>
                <span className={r.pass ? 'text-emerald-400' : 'text-red-400'}>
                  {r.kg.toFixed(0)} kg, ratio {r.ratio.toFixed(2)}, {r.deflection.toFixed(1)} mm
                </span>
              </button>
            ))}
          </div>
        )}

        {result && (
          <div className={`${CARD} page-in space-y-4`}>
            <p className={`text-center text-lg font-extrabold ${result.pass ? 'text-emerald-400' : 'text-red-400'}`}>
              {result.pass ? 'All members pass' : 'Some members fail'}
            </p>
            <p className="text-center text-sm text-slate-300">
              Highest ratio {result.maxRatio.toFixed(2)}, steel {result.weightKg.toFixed(0)} kg, deflection {result.deflection.toFixed(1)} mm
              at factored load (span/360 is {limit.toFixed(1)} mm)
            </p>
            <p className="text-center text-xs text-slate-400">
              Support forces (vertical): {result.reactions.map((r) => `joint ${r.node}: ${r.y.toFixed(1)} kN`).join(', ')}
            </p>
            <div className="max-h-72 overflow-auto">
              <table className="w-full text-left text-xs">
                <thead className="text-slate-400">
                  <tr>
                    {['Member', 'Joints', 'Force (kN)', 'Capacity (kN)', 'Ratio'].map((h) => (
                      <th key={h} className="py-1 font-semibold">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {result.forces.map((f) => (
                    <tr key={f.id} className="border-t border-slate-800">
                      <td className="py-1">{f.id}</td>
                      <td>{f.from} to {f.to}</td>
                      <td>{f.force.toFixed(1)}</td>
                      <td>{f.capacity.toFixed(1)}</td>
                      <td className={f.pass ? 'text-emerald-400' : 'text-red-400'}>{f.ratio.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-xs text-amber-300">
              Joints are treated as pins. Connections, local buckling and holes in tension members are not checked.
            </p>
            <div className="text-center">
              <button type="button" onClick={downloadPdf} className={OUTLINE}>
                Download PDF
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}