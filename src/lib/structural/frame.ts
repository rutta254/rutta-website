// Linear elastic frame analysis, 6 freedoms per joint. y is up. Units: m, kN, kNm; sections in mm, MPa.

export type Code = 'AISC360' | 'EC3' | 'BS5950';
export type SectionType = 'IBEAM' | 'RHS' | 'CHS';

export interface FrameInput {
  code: Code; mode: '2D' | '3D'; base: 'fixed' | 'pinned';
  spanX: number; spanZ: number; storyHeight: number; stories: number; baysX: number; baysZ: number;
  udl: number; windX: number; windZ: number; selfWeight: boolean;
  section: SectionType; b: number; h: number; t: number; tw: number; fy: number; k: number;
  nodeLoads: Record<number, { x: number; y: number; z: number }>;
  memberLoads: Record<number, number>;
}

type V3 = [number, number, number];
export interface Node { p: V3; base: boolean; load: V3 }
export interface Member { a: number; b: number; column: boolean; w: number }

export function buildFrame(i: FrameInput) {
  const need = (ok: boolean, message: string) => {
    if (!ok) throw new Error(message);
  };
  const three = i.mode === '3D';
  const nx = Math.round(i.baysX);
  const nz = three ? Math.round(i.baysZ) : 0;
  const ns = Math.round(i.stories);
  need(i.spanX > 0 && i.storyHeight > 0 && (!three || i.spanZ > 0), 'Enter spans and storey height greater than 0');
  need(nx >= 1 && ns >= 1 && (!three || nz >= 1), 'Use at least 1 bay and 1 storey');
  need((ns + 1) * (nx + 1) * (nz + 1) <= 250, 'That frame is too large: reduce the bays or storeys');

  const nodes: Node[] = [];
  const members: Member[] = [];
  const id = (s: number, x: number, z: number) => s * (nx + 1) * (nz + 1) + x * (nz + 1) + z;
  for (let s = 0; s <= ns; s++)
    for (let x = 0; x <= nx; x++)
      for (let z = 0; z <= nz; z++)
        nodes.push({
          p: [(x * i.spanX) / nx, s * i.storyHeight, three ? (z * i.spanZ) / nz - i.spanZ / 2 : 0],
          base: s === 0,
          // Wind is the total force per floor, shared along the windward face
          load: [s > 0 && x === 0 ? i.windX / (nz + 1) : 0, 0, three && s > 0 && z === 0 ? i.windZ / (nx + 1) : 0],
        });

  const add = (a: number, b: number, column: boolean) =>
    members.push({ a, b, column, w: column ? 0 : i.memberLoads[members.length + 1] ?? i.udl });
  for (let s = 0; s < ns; s++) for (let x = 0; x <= nx; x++) for (let z = 0; z <= nz; z++) add(id(s, x, z), id(s + 1, x, z), true);
  for (let s = 1; s <= ns; s++) for (let x = 0; x < nx; x++) for (let z = 0; z <= nz; z++) add(id(s, x, z), id(s, x + 1, z), false);
  for (let s = 1; s <= ns; s++) for (let x = 0; x <= nx; x++) for (let z = 0; z < nz; z++) add(id(s, x, z), id(s, x, z + 1), false);

  Object.entries(i.nodeLoads).forEach(([n, f]) => {
    const node = nodes[Number(n) - 1];
    if (node) [f.x, f.y, f.z].forEach((v, k) => (node.load[k] += v || 0));
  });
  return { nodes, members };
}

export function sectionProps(i: FrameInput) {
  const { section, b, h, t, tw } = i;
  if (!(h > 0 && t > 0 && (section === 'CHS' || b > 0))) throw new Error('Enter the section sizes');
  if (!(2 * t < (section === 'CHS' ? h : Math.min(b, h)) || (section === 'IBEAM' && 2 * t < h && tw > 0 && tw < b)))
    throw new Error('Check the section thickness');
  if (section === 'CHS') {
    const A = (Math.PI / 4) * (h ** 2 - (h - 2 * t) ** 2);
    const I = (Math.PI / 64) * (h ** 4 - (h - 2 * t) ** 4);
    return { A, Iz: I, Iy: I, J: 2 * I, Zz: (2 * I) / h, Zy: (2 * I) / h, Av: A / 2 };
  }
  if (section === 'RHS') {
    const A = b * h - (b - 2 * t) * (h - 2 * t);
    const Iz = (b * h ** 3 - (b - 2 * t) * (h - 2 * t) ** 3) / 12;
    const Iy = (h * b ** 3 - (h - 2 * t) * (b - 2 * t) ** 3) / 12;
    const J = (2 * t * (b - t) ** 2 * (h - t) ** 2) / (b + h - 2 * t);
    return { A, Iz, Iy, J, Zz: (2 * Iz) / h, Zy: (2 * Iy) / b, Av: 2 * h * t };
  }
  if (!(tw > 0 && tw < b)) throw new Error('Check the web thickness');
  const A = 2 * b * t + (h - 2 * t) * tw;
  const Iz = (b * h ** 3 - (b - tw) * (h - 2 * t) ** 3) / 12;
  const Iy = (2 * t * b ** 3 + (h - 2 * t) * tw ** 3) / 12;
  const J = (2 * b * t ** 3 + (h - 2 * t) * tw ** 3) / 3;
  return { A, Iz, Iy, J, Zz: (2 * Iz) / h, Zy: (2 * Iy) / b, Av: h * tw };
}

function compression(code: Code, A: number, fy: number, s: number) {
  const E = 210000;
  const fe = (Math.PI ** 2 * E) / s ** 2;
  if (code === 'AISC360') return (0.9 * (s <= 4.71 * Math.sqrt(E / fy) ? 0.658 ** (fy / fe) * fy : 0.877 * fe) * A) / 1000;
  if (code === 'EC3') {
    const l = s / (Math.PI * Math.sqrt(E / fy));
    const phi = 0.5 * (1 + 0.49 * (l - 0.2) + l * l);
    return (Math.min(1, 1 / (phi + Math.sqrt(phi * phi - l * l))) * A * fy) / 1000;
  }
  const eta = Math.max(0, (5.5 * (s - 0.2 * Math.PI * Math.sqrt(E / fy))) / 1000);
  const phi = (fy + (eta + 1) * fe) / 2;
  return ((fe * fy) / (phi + Math.sqrt(phi * phi - fe * fy))) * (A / 1000);
}

// Solves a symmetric positive system (Cholesky)
function solve(K: number[][], F: number[]) {
  const n = F.length;
  const L = K.map((row) => row.slice());
  for (let j = 0; j < n; j++) {
    let d = L[j][j];
    for (let k = 0; k < j; k++) d -= L[j][k] ** 2;
    if (!(d > 1e-9 * Math.max(1, K[j][j]))) throw new Error('The frame is unstable. Check the supports and section.');
    L[j][j] = Math.sqrt(d);
    for (let r = j + 1; r < n; r++) {
      let v = L[r][j];
      for (let k = 0; k < j; k++) v -= L[r][k] * L[j][k];
      L[r][j] = v / L[j][j];
    }
  }
  const x = F.slice();
  for (let r = 0; r < n; r++) {
    for (let k = 0; k < r; k++) x[r] -= L[r][k] * x[k];
    x[r] /= L[r][r];
  }
  for (let r = n - 1; r >= 0; r--) {
    for (let k = r + 1; k < n; k++) x[r] -= L[k][r] * x[k];
    x[r] /= L[r][r];
  }
  return x;
}

export function analyseFrame(i: FrameInput) {
  const { nodes, members } = buildFrame(i);
  const s = sectionProps(i);
  if (!(i.fy > 0 && i.k > 0)) throw new Error('Enter the steel strength and effective length factor');
  const E = 210e6; // kN/m2
  const G = E / 2.6;
  const A = s.A * 1e-6;
  const Iz = s.Iz * 1e-12;
  const Iy = s.Iy * 1e-12;
  const J = s.J * 1e-12;
  const factor = i.code === 'AISC360' ? 1.2 : i.code === 'EC3' ? 1.35 : 1.4;
  const own = i.selfWeight ? (factor * A * 7850 * 9.81) / 1000 : 0; // kN per metre

  const size = nodes.length * 6;
  const K = Array.from({ length: size }, () => new Array(size).fill(0));
  const F = new Array(size).fill(0);
  nodes.forEach((n, j) => n.load.forEach((v, c) => (F[6 * j + c] += v)));

  const bars = members.map((m) => {
    const d = nodes[m.b].p.map((v, c) => v - nodes[m.a].p[c]);
    const L = Math.hypot(...d);
    const x = d.map((v) => v / L) as V3;
    // Local y is "up" for beams and global X for columns, so the strong axis resists gravity and X sway
    const up: V3 = Math.abs(x[1]) > 0.999 ? [1, 0, 0] : [0, 1, 0];
    const dot = x[0] * up[0] + x[1] * up[1] + x[2] * up[2];
    const raw = up.map((v, c) => v - dot * x[c]);
    const y = raw.map((v) => v / Math.hypot(...raw)) as V3;
    const z: V3 = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]];
    const R = [x, y, z];

    const k = Array.from({ length: 12 }, () => new Array(12).fill(0));
    const set = (p: number, q: number, v: number) => ((k[p][q] = v), (k[q][p] = v));
    ([[0, (E * A) / L], [3, (G * J) / L]] as const).forEach(([p, v]) => {
      set(p, p, v);
      set(p + 6, p + 6, v);
      set(p, p + 6, -v);
    });
    // [translation, rotation, inertia, sign]
    ([[1, 5, Iz, 1], [2, 4, Iy, -1]] as const).forEach(([v, r, I, g]) => {
      const a = (12 * E * I) / L ** 3;
      const c = (g * 6 * E * I) / L ** 2;
      set(v, v, a);
      set(v + 6, v + 6, a);
      set(v, v + 6, -a);
      set(v, r, c);
      set(v, r + 6, c);
      set(v + 6, r, -c);
      set(v + 6, r + 6, -c);
      set(r, r, (4 * E * I) / L);
      set(r + 6, r + 6, (4 * E * I) / L);
      set(r, r + 6, (2 * E * I) / L);
    });

    const w = m.w + own;
    const wl = R.map((axis) => -w * axis[1]); // load per metre in local x, y, z
    const fixed = new Array(12).fill(0);
    [0, 6].forEach((end) => wl.forEach((v, c) => (fixed[end + c] = (v * L) / 2)));
    fixed[5] = (wl[1] * L * L) / 12;
    fixed[11] = -fixed[5];
    fixed[4] = -(wl[2] * L * L) / 12;
    fixed[10] = -fixed[4];

    const dofs = [m.a, m.b].flatMap((n) => [0, 1, 2, 3, 4, 5].map((c) => 6 * n + c));
    const T = Array.from({ length: 12 }, () => new Array(12).fill(0));
    for (let block = 0; block < 4; block++)
      for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) T[3 * block + r][3 * block + c] = R[r][c];
    const kT = k.map((row) => T[0].map((_, q) => row.reduce((sum, v, p) => sum + v * T[p][q], 0)));
    dofs.forEach((P, p) => {
      F[P] += T.reduce((sum, row, r) => sum + row[p] * fixed[r], 0);
      dofs.forEach((Q, q) => (K[P][Q] += T.reduce((sum, row, r) => sum + row[p] * kT[r][q], 0)));
    });
    return { L, k, T, dofs, fixed, wl, y };
  });

  const held = (j: number, c: number) =>
    (nodes[j].base && (c < 3 || i.base === 'fixed')) || (i.mode === '2D' && (c === 2 || c === 3 || c === 4));
  const free: number[] = [];
  nodes.forEach((_, j) => [0, 1, 2, 3, 4, 5].forEach((c) => !held(j, c) && free.push(6 * j + c)));
  const solved = solve(free.map((p) => free.map((q) => K[p][q])), free.map((p) => F[p]));
  const u = new Array(size).fill(0);
  free.forEach((p, j) => (u[p] = solved[j]));

  const slender = (i.k * 1000) / Math.sqrt(Math.min(s.Iz, s.Iy) / s.A);
  const phi = i.code === 'AISC360' ? 0.9 : 1;
  const Mz0 = (phi * s.Zz * i.fy) / 1e6;
  const My0 = (phi * s.Zy * i.fy) / 1e6;
  const V0 = (phi * 0.58 * i.fy * s.Av) / 1000;

  const forces = bars.map((bar, j) => {
    const { L, k, T, dofs, fixed, wl } = bar;
    const local = T.map((row) => row.reduce((sum, v, q) => sum + v * u[dofs[q]], 0));
    const f = k.map((row, p) => row.reduce((sum, v, q) => sum + v * local[q], 0) - fixed[p]);
    const moment = (x: number) => -f[5] + f[1] * x + (wl[1] * x * x) / 2;
    const peak = wl[1] ? -f[1] / wl[1] : -1;
    const Mz = Math.max(...[0, L, peak].filter((x) => x >= 0 && x <= L).map((x) => Math.abs(moment(x))));
    const My = Math.max(Math.abs(f[4]), Math.abs(f[10]));
    const shear = Math.max(Math.hypot(f[1], f[2]), Math.hypot(f[7], f[8]));
    const axial = (f[6] - f[0]) / 2; // tension positive
    const N = Math.max(Math.abs(f[0]), Math.abs(f[6]));
    const squash = (phi * s.A * i.fy) / 1000;
    const Nr = axial < 0 ? compression(i.code, s.A, i.fy, slender * L) : squash;
    const ratio = N / Nr + Mz / Mz0 + My / My0;
    // Mid-span sag of a beam, measured from the line joining its ends
    const sag = members[j].column ? 0 : Math.abs((L / 8) * (local[5] - local[11]) + (wl[1] * L ** 4) / (384 * E * Iz)) * 1000;
    return {
      id: j + 1, column: members[j].column, length: L, axial, shear, Mz, My, ratio, sag,
      pass: ratio <= 1 && shear <= V0,
      curve: Array.from({ length: 13 }, (_, n) => moment((n * L) / 12)),
      axisY: bar.y,
    };
  });

  const reactions = nodes.flatMap((n, j) => {
    if (!n.base) return [];
    const r = [0, 1, 2, 3, 4, 5].map((c) => (held(j, c) ? K[6 * j + c].reduce((sum, v, q) => sum + v * u[q], 0) - F[6 * j + c] : 0));
    return [{ node: j + 1, x: r[0], y: r[1], z: r[2] }];
  });

  const moves = nodes.map((_, j) => [u[6 * j], u[6 * j + 1], u[6 * j + 2]] as V3);
  let drift = 0;
  members.forEach((m) => {
    if (m.column) drift = Math.max(drift, Math.hypot(moves[m.b][0] - moves[m.a][0], moves[m.b][2] - moves[m.a][2]) * 1000);
  });
  const sag = Math.max(0, ...forces.map((f) => f.sag));
  const weightKg = bars.reduce((sum, b) => sum + b.L, 0) * A * 7850;

  return {
    nodes, members, forces, reactions, moves, drift, sag, weightKg,
    maxRatio: Math.max(...forces.map((f) => f.ratio)),
    pass: forces.every((f) => f.pass),
  };
}