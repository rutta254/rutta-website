'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { analyseFrame, buildFrame, type FrameInput } from '@/lib/structural/frame';

const OPTIONS = {
  code: [['AISC360', 'AISC 360'], ['EC3', 'Eurocode 3'], ['BS5950', 'BS 5950']],
  mode: [['2D', '2D frame'], ['3D', '3D frame']],
  base: [['fixed', 'Fixed'], ['pinned', 'Pinned']],
  section: [['IBEAM', 'I section'], ['RHS', 'Rectangular hollow'], ['CHS', 'Circular hollow']],
};

const START: FrameInput = {
  code: 'AISC360', mode: '3D', base: 'fixed', spanX: 12, spanZ: 10, storyHeight: 3.5, stories: 3, baysX: 2, baysZ: 2,
  udl: 12, windX: 15, windZ: 10, selfWeight: true,
  section: 'IBEAM', b: 200, h: 300, t: 10, tw: 6.5, fy: 355, k: 1.5, nodeLoads: {}, memberLoads: {},
};
type ChoiceKey = 'code' | 'mode' | 'base' | 'section';
type NumberKey = 'spanX' | 'spanZ' | 'storyHeight' | 'stories' | 'baysX' | 'baysZ' | 'udl' | 'windX' | 'windZ' | 'b' | 'h' | 't' | 'tw' | 'fy' | 'k';
type Result = ReturnType<typeof analyseFrame>;
type View = 'forces' | 'moments' | 'bent';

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

function FrameView({ input, result, view }: { input: FrameInput; result: Result | null; view: View }) {
  const mountRef = useRef<HTMLDivElement>(null);
  const geometry = JSON.stringify([input.mode, input.spanX, input.spanZ, input.storyHeight, input.stories, input.baysX, input.baysZ]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    let model: ReturnType<typeof buildFrame>;
    try {
      model = result ?? buildFrame(input);
    } catch {
      return;
    }

    const size = Math.max(input.spanX, input.storyHeight * input.stories, input.mode === '3D' ? input.spanZ : 0);
    let biggest = 0;
    result?.moves.forEach((m) => (biggest = Math.max(biggest, Math.hypot(...m))));
    const scale = view === 'bent' && biggest > 0 ? (size * 0.05) / biggest : 0;
    const points = model.nodes.map((n, i) => {
      const move = result?.moves[i] ?? [0, 0, 0];
      return new THREE.Vector3(n.p[0] + move[0] * scale, n.p[1] + move[1] * scale, n.p[2] + move[2] * scale);
    });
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
    scene.add(new THREE.AmbientLight(0xffffff, 1.4));

    const radius = size * 0.004;
    const largestMoment = Math.max(1e-9, ...(result?.forces.map((f) => f.Mz) ?? []));

    model.members.forEach((m, i) => {
      const f = result?.forces[i];
      const color = !f ? 0x94a3b8 : !f.pass ? 0xef4444 : f.ratio > 0.7 ? 0xfacc15 : 0x34d399;
      const direction = points[m.b].clone().sub(points[m.a]);
      const mesh = new THREE.Mesh(
        new THREE.CylinderGeometry(radius, radius, direction.length(), 6),
        new THREE.MeshStandardMaterial({ color })
      );
      mesh.position.copy(points[m.a]).add(points[m.b]).multiplyScalar(0.5);
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.clone().normalize());
      scene.add(mesh);

      if (view === 'moments' && f) {
        const axis = new THREE.Vector3(...f.axisY);
        const line = f.curve.map((value, n) =>
          points[m.a].clone().addScaledVector(direction, n / 12).addScaledVector(axis, (-value / largestMoment) * size * 0.08)
        );
        const shape = new THREE.BufferGeometry().setFromPoints([points[m.a], ...line, points[m.b]]);
        scene.add(new THREE.Line(shape, new THREE.LineBasicMaterial({ color: 0xf472b6 })));
      }
    });

    model.nodes.forEach((n, i) => {
      const mesh = new THREE.Mesh(
        n.base ? new THREE.BoxGeometry(radius * 6, radius * 3, radius * 6) : new THREE.SphereGeometry(radius * 1.8, 8, 8),
        new THREE.MeshStandardMaterial({ color: n.base ? 0x64748b : 0x38bdf8 })
      );
      mesh.position.copy(points[i]);
      scene.add(mesh);
      if (model.nodes.length > 40) return;
      const canvas = document.createElement('canvas');
      canvas.width = 64;
      canvas.height = 32;
      const context = canvas.getContext('2d')!;
      context.fillStyle = '#e2e8f0';
      context.font = 'bold 24px sans-serif';
      context.textAlign = 'center';
      context.fillText(String(i + 1), 32, 24);
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas), depthTest: false }));
      sprite.scale.set(size * 0.07, size * 0.035, 1);
      sprite.position.copy(points[i]).add(new THREE.Vector3(0, size * 0.03, 0));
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
        if (o instanceof THREE.Mesh || o instanceof THREE.Line) {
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
  }, [geometry, result, view]); // eslint-disable-line react-hooks/exhaustive-deps

  return <div ref={mountRef} className="frame-analysis-view h-96 w-full overflow-hidden rounded-xl" />;
}

export default function FrameAnalysisTool() {
  const [input, setInput] = useState<FrameInput>(START);
  const [solved, setSolved] = useState<{ key: string; data: Result } | null>(null);
  const [error, setError] = useState('');
  const [view, setView] = useState<View>('forces');
  const [point, setPoint] = useState({ node: 1, x: 0, y: -20, z: 0 });
  const [beam, setBeam] = useState({ member: 1, w: 25 });
  const rootRef = useRef<HTMLDivElement>(null);

  const key = JSON.stringify(input);
  const result = solved?.key === key ? solved.data : null;
  const three = input.mode === '3D';
  const extras = Object.keys(input.nodeLoads).length + Object.keys(input.memberLoads).length;

  const layout = ['mode', 'stories', 'baysX', 'baysZ'];
  const set = (name: keyof FrameInput, value: unknown) =>
    setInput((old) => ({ ...old, [name]: value, ...(layout.includes(name) ? { nodeLoads: {}, memberLoads: {} } : {}) }));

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
      setSolved({ key, data: analyseFrame(input) });
      setError('');
    } catch (err) {
      setSolved(null);
      setError(err instanceof Error ? err.message : 'Analysis failed');
    }
  };

  const addBeamLoad = () => {
    let members: ReturnType<typeof buildFrame>['members'] = [];
    try {
      members = buildFrame(input).members;
    } catch {
      // handled below
    }
    const target = members[beam.member - 1];
    if (!target || target.column) return setError('Enter a beam member number (columns take no line load).');
    setError('');
    set('memberLoads', { ...input.memberLoads, [beam.member]: beam.w || 0 });
  };

  const driftLimit = (input.storyHeight * 1000) / 300;
  const sagLimit = (input.spanX / input.baysX) * (1000 / 360);

  const downloadPdf = () => {
    if (!result) return;
    const doc = new jsPDF();
    doc.setFontSize(14);
    doc.text('Haya Structures: frame calculation', 14, 16);
    doc.setFontSize(9);
    doc.text(`${input.mode} frame, ${OPTIONS.code.find(([id]) => id === input.code)![1]}, ${new Date().toLocaleDateString()}`, 14, 22);
    autoTable(doc, {
      startY: 26,
      head: [['Item', 'Value']],
      body: [
        ['Layout', `${input.spanX} m${three ? ` x ${input.spanZ} m` : ''}, ${input.baysX}${three ? ` x ${input.baysZ}` : ''} bays, ${input.stories} storeys of ${input.storyHeight} m, ${input.base} bases`],
        ['Factored loads', `beams ${input.udl} kN/m, wind per floor X ${input.windX} kN${three ? `, Z ${input.windZ} kN` : ''}${input.selfWeight ? ', self-weight' : ''}`],
        ['Individual loads', [
          ...Object.entries(input.nodeLoads).map(([n, f]) => `joint ${n}: ${f.x}, ${f.y}, ${f.z} kN`),
          ...Object.entries(input.memberLoads).map(([n, w]) => `member ${n}: ${w} kN/m`),
        ].join('; ') || 'none'],
        ['Section', `${input.section} ${input.b} x ${input.h} x ${input.t} mm, fy ${input.fy} MPa, K ${input.k}`],
        ['Steel weight', `${result.weightKg.toFixed(0)} kg`],
        ['Storey drift', `${result.drift.toFixed(1)} mm (height/300 = ${driftLimit.toFixed(1)} mm)`],
        ['Beam sag', `${result.sag.toFixed(1)} mm (span/360 = ${sagLimit.toFixed(1)} mm)`],
        ['Result', result.pass ? 'All members pass strength' : 'Some members fail strength'],
      ],
    });
    autoTable(doc, {
      head: [['Member', 'Type', 'Axial kN', 'Shear kN', 'M major kNm', 'M minor kNm', 'Ratio', 'Result']],
      body: result.forces.map((f) => [
        f.id, f.column ? 'Column' : 'Beam', f.axial.toFixed(1), f.shear.toFixed(1), f.Mz.toFixed(1), f.My.toFixed(1), f.ratio.toFixed(2), f.pass ? 'Pass' : 'Fail',
      ]),
      styles: { fontSize: 8 },
    });
    autoTable(doc, {
      head: [['Support joint', 'Rx kN', 'Ry kN', 'Rz kN']],
      body: result.reactions.map((r) => [r.node, r.x.toFixed(1), r.y.toFixed(1), r.z.toFixed(1)]),
    });

    const lastY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 240;
    let y = lastY + 12;
    if (y > 270) {
      doc.addPage();
      y = 20;
    }
    doc.text('Checked by: ______________________', 14, y);
    doc.text('Signature and date: ______________________', 110, y);

    const canvas = rootRef.current?.querySelector<HTMLCanvasElement>('.frame-analysis-view canvas');
    if (canvas) {
      doc.addPage();
      doc.addImage(canvas.toDataURL('image/png'), 'PNG', 14, 14, 182, (182 * canvas.height) / canvas.width);
    }
    doc.save('Haya_frame_calculation.pdf');
  };

  return (
    <div ref={rootRef} className="mx-auto grid max-w-6xl grid-cols-1 gap-6 lg:grid-cols-[360px_1fr]">
      <div className={`${CARD} space-y-4 self-start`}>
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-sky-400">Analysis & Check</span>
          <span className="text-xs text-slate-500">Manual run</span>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {select('Frame', 'mode')}
          {select('Design code', 'code')}
          {field('spanX', 'Total length (m)')}
          {field('baysX', 'Bays along length')}
          {three && field('spanZ', 'Total width (m)')}
          {three && field('baysZ', 'Bays across')}
          {field('storyHeight', 'Storey height (m)')}
          {field('stories', 'Storeys')}
          {select('Bases', 'base')}
        </div>

        <div className="grid grid-cols-2 gap-3 border-t border-slate-800 pt-4">
          {field('udl', 'Beam load (kN/m)')}
          {field('windX', 'Wind per floor, X (kN)')}
          {three && field('windZ', 'Wind per floor, Z (kN)')}
          <label className="flex items-center gap-2 text-xs text-slate-400">
            <input type="checkbox" checked={input.selfWeight} onChange={(e) => set('selfWeight', e.target.checked)} />
            Add self-weight
          </label>
        </div>
        <p className="text-xs text-slate-500">Enter factored loads.</p>

        <details className="rounded-xl border border-slate-800 p-3">
          <summary className="cursor-pointer text-sm font-bold text-white">Individual loads ({extras})</summary>
          <p className="mt-2 text-xs text-slate-500">Joint loads: up and right are positive. Beam line loads: down is positive.</p>
          <div className="mt-2 grid grid-cols-4 gap-2">
            {(['node', 'x', 'y', 'z'] as const).map((name) => (
              <NumberField key={name} label={name === 'node' ? 'Joint' : `${name.toUpperCase()} (kN)`} value={point[name]} onChange={(n) => setPoint((old) => ({ ...old, [name]: n }))} />
            ))}
          </div>
          <button
            type="button"
            className="mt-2 text-sm font-semibold text-sky-400"
            onClick={() => set('nodeLoads', { ...input.nodeLoads, [point.node]: { x: point.x || 0, y: point.y || 0, z: point.z || 0 } })}
          >
            Add joint load
          </button>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <NumberField label="Beam member no." value={beam.member} onChange={(n) => setBeam((old) => ({ ...old, member: n }))} />
            <NumberField label="Line load (kN/m)" value={beam.w} onChange={(n) => setBeam((old) => ({ ...old, w: n }))} />
          </div>
          <button type="button" className="mt-2 text-sm font-semibold text-sky-400" onClick={addBeamLoad}>
            Set beam load
          </button>
          {extras > 0 && (
            <button type="button" className="mt-2 block text-sm text-slate-400 hover:text-red-400" onClick={() => setInput({ ...input, nodeLoads: {}, memberLoads: {} })}>
              Clear individual loads
            </button>
          )}
        </details>

        <div className="space-y-3 border-t border-slate-800 pt-4">
          {select('Section (all members)', 'section')}
          <div className="grid grid-cols-2 gap-3">
            {input.section !== 'CHS' && field('b', 'Width b (mm)')}
            {field('h', input.section === 'CHS' ? 'Diameter (mm)' : 'Depth h (mm)')}
            {field('t', input.section === 'IBEAM' ? 'Flange thickness (mm)' : 'Thickness (mm)')}
            {input.section === 'IBEAM' && field('tw', 'Web thickness (mm)')}
            {field('fy', 'Steel strength (MPa)')}
            {field('k', 'Column length factor K')}
          </div>
        </div>

        <button type="button" onClick={analyse} className="w-full rounded-full bg-sky-500 py-3 font-bold text-slate-950 transition-colors hover:bg-sky-400">
          Analyse frame
        </button>
        {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
      </div>

      <div className="min-w-0 space-y-6">
        <div className={CARD}>
          <FrameView input={input} result={result} view={view} />
          <div className="mt-3 flex justify-center gap-2">
            {([['forces', 'Stress colours'], ['moments', 'Bending moments'], ['bent', 'Bent shape']] as const).map(([id, title]) => (
              <button
                key={id}
                type="button"
                aria-pressed={view === id}
                onClick={() => setView(id)}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold ${view === id ? 'bg-sky-500 text-slate-950' : 'bg-slate-950 text-slate-400'}`}
              >
                {title}
              </button>
            ))}
          </div>
        </div>

        {result && (
          <div className={`${CARD} page-in space-y-4`}>
            <p className={`text-center text-lg font-extrabold ${result.pass ? 'text-emerald-400' : 'text-red-400'}`}>
              {result.pass ? 'All members pass strength' : 'Some members fail strength'}
            </p>
            <p className="text-center text-sm text-slate-300">
              Highest ratio {result.maxRatio.toFixed(2)}, steel {result.weightKg.toFixed(0)} kg
            </p>
            <p className="text-center text-xs text-slate-400">
              <span className={result.drift > driftLimit ? 'text-red-400' : ''}>Storey drift {result.drift.toFixed(1)} mm (guide {driftLimit.toFixed(1)})</span>
              {', '}
              <span className={result.sag > sagLimit ? 'text-red-400' : ''}>beam sag {result.sag.toFixed(1)} mm (guide {sagLimit.toFixed(1)})</span>
              , at factored loads
            </p>
            <div className="max-h-72 overflow-auto">
              <table className="w-full text-left text-xs">
                <thead className="text-slate-400">
                  <tr>
                    {['Member', 'Axial (kN)', 'Shear (kN)', 'Moment (kNm)', 'Ratio'].map((h) => (
                      <th key={h} className="py-1 font-semibold">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {result.forces.map((f) => (
                    <tr key={f.id} className="border-t border-slate-800">
                      <td className="py-1">{f.id} {f.column ? 'column' : 'beam'}</td>
                      <td>{f.axial.toFixed(1)}</td>
                      <td>{f.shear.toFixed(1)}</td>
                      <td>{Math.max(f.Mz, f.My).toFixed(1)}</td>
                      <td className={f.pass ? 'text-emerald-400' : 'text-red-400'}>{f.ratio.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-xs text-amber-300">
              First-order analysis: second-order (P-Delta) effects, lateral torsional buckling, connections and local buckling are not checked.
            </p>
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
