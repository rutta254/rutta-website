// Pin-jointed truss analysis. Units: m, kN, mm for sections, MPa. y is up.

export type Code = 'AISC360' | 'EC3' | 'BS5950';
export type Shape =
  | 'pratt' | 'howe' | 'warren' | 'pitched_pratt' | 'pitched_howe' | 'fink' | 'king_post' | 'queen_post'
  | 'scissors' | 'bowstring' | 'space_grid' | 'triangular_prism' | 'dome';
export type SectionType = 'RHS' | 'CHS' | 'IBEAM' | 'ANGLE';

export interface TrussInput {
  code: Code; shape: Shape;
  span: number; height: number; width: number; bays: number; baysY: number;
  topLoad: number; bottomLoad: number; areaLoad: number; selfWeight: boolean;
  section: SectionType; b: number; h: number; t: number; tw: number; fy: number;
  nodeLoads: Record<number, { x: number; y: number; z: number }>;
}

export interface Node { x: number; y: number; z: number; fix: [boolean, boolean, boolean]; load: [number, number, number] }

export const is3D = (s: Shape) => s === 'space_grid' || s === 'triangular_prism' || s === 'dome';

export function buildTruss(i: TrussInput) {
  const nodes: Node[] = [];
  const members: [number, number][] = [];
  const L = i.span;
  const H = i.height;
  const W = i.width;
  const flat3d = is3D(i.shape);
  if (!(L > 0 && H > 0)) throw new Error('Enter a span and height greater than 0');
  if (flat3d && !(W > 0)) throw new Error('Enter a width greater than 0');

  const node = (x: number, y: number, z = 0) => {
    nodes.push({ x, y, z, fix: [false, false, !flat3d], load: [0, 0, 0] });
    return nodes.length - 1;
  };
  const link = (a: number, b: number) => {
    if (a !== b && !members.some(([p, q]) => (p === a && q === b) || (p === b && q === a))) members.push([a, b]);
  };
  const chain = (ids: number[]) => ids.slice(1).forEach((id, j) => link(ids[j], id));
  const pinned = (id: number) => (nodes[id].fix = [true, true, true]);
  const addLoad = (id: number, y: number) => (nodes[id].load[1] -= y);
  // Spreads a load per metre along a chord onto its joints
  const chordLoad = (ids: number[], w: number) =>
    ids.slice(1).forEach((id, j) => {
      const half = (w * Math.abs(nodes[id].x - nodes[ids[j]].x)) / 2;
      addLoad(id, half);
      addLoad(ids[j], half);
    });
  const planar = (top: number[], bottom: number[]) => {
    chordLoad(top, i.topLoad);
    chordLoad(bottom, i.bottomLoad);
    pinned(bottom[0]);
    nodes[bottom[bottom.length - 1]].fix = [false, true, true];
  };

  if (i.shape === 'king_post') {
    const [a, m, b, t] = [node(0, 0), node(L / 2, 0), node(L, 0), node(L / 2, H)];
    chain([a, m, b]);
    chain([a, t, b]);
    link(m, t);
    planar([a, t, b], [a, m, b]);
  } else if (i.shape === 'queen_post') {
    const [a, c, d, b] = [node(0, 0), node(L / 3, 0), node((2 * L) / 3, 0), node(L, 0)];
    const [p, q] = [node(L / 3, H), node((2 * L) / 3, H)];
    chain([a, c, d, b]);
    chain([a, p, q, b]);
    link(c, p);
    link(d, q);
    link(c, q);
    planar([a, p, q, b], [a, c, d, b]);
  } else if (i.shape === 'fink') {
    const [a, c, d, b] = [node(0, 0), node(L / 3, 0), node((2 * L) / 3, 0), node(L, 0)];
    const [p, t, q] = [node(L / 4, H / 2), node(L / 2, H), node((3 * L) / 4, H / 2)];
    chain([a, c, d, b]);
    chain([a, p, t, q, b]);
    chain([p, c, t, d, q]);
    planar([a, p, t, q, b], [a, c, d, b]);
  } else if (!flat3d) {
    const n = Math.round(i.bays);
    if (!(n >= 2 && n <= 30)) throw new Error('Use 2 to 30 bays');
    const pitched = ['pitched_pratt', 'pitched_howe', 'scissors'].includes(i.shape);
    if ((pitched || i.shape === 'bowstring') && n % 2 !== 0) throw new Error('This shape needs an even number of bays');
    const rise = (j: number) => 1 - Math.abs((2 * j) / n - 1);
    const bottom = Array.from({ length: n + 1 }, (_, j) => node((j * L) / n, i.shape === 'scissors' ? 0.4 * H * rise(j) : 0));
    const top = bottom.map((id, j) => {
      const y = pitched ? H * rise(j) : i.shape === 'bowstring' ? (4 * H * j * (n - j)) / (n * n) : H;
      return y - nodes[id].y < 1e-9 ? id : node((j * L) / n, y);
    });
    chain(bottom);
    chain(top);
    for (let j = 0; j <= n; j++) link(bottom[j], top[j]);
    const howe = i.shape === 'howe' || i.shape === 'pitched_howe';
    for (let j = 0; j < n; j++) {
      if (top[j] === bottom[j] || top[j + 1] === bottom[j + 1]) continue; // end triangle
      let rising = j >= n / 2; // Pratt: diagonals in tension under gravity
      if (pitched) rising = j < n / 2;
      if (howe) rising = !rising;
      if (i.shape === 'warren') rising = j % 2 === 0;
      if (rising) link(bottom[j], top[j + 1]);
      else link(top[j], bottom[j + 1]);
    }
    planar(top, bottom);
  } else if (i.shape === 'space_grid') {
    const nx = Math.round(i.bays);
    const ny = Math.round(i.baysY);
    if (!(nx >= 2 && nx <= 12 && ny >= 2 && ny <= 12)) throw new Error('Use 2 to 12 bays each way');
    const base = Array.from({ length: nx + 1 }, (_, a) =>
      Array.from({ length: ny + 1 }, (_, c) => {
        const id = node((a * L) / nx, 0, (c * W) / ny - W / 2);
        if (a === 0 || a === nx || c === 0 || c === ny) pinned(id);
        return id;
      })
    );
    const top = Array.from({ length: nx }, (_, a) =>
      Array.from({ length: ny }, (_, c) => node(((a + 0.5) * L) / nx, H, ((c + 0.5) * W) / ny - W / 2))
    );
    base.forEach(chain);
    top.forEach(chain);
    for (let c = 0; c <= ny; c++) chain(base.map((row) => row[c]));
    for (let c = 0; c < ny; c++) chain(top.map((row) => row[c]));
    top.forEach((row, a) =>
      row.forEach((id, c) => {
        [base[a][c], base[a + 1][c], base[a][c + 1], base[a + 1][c + 1]].forEach((corner) => link(corner, id));
        addLoad(id, i.areaLoad * (L / nx) * (W / ny));
      })
    );
  } else if (i.shape === 'triangular_prism') {
    const n = Math.round(i.bays);
    if (!(n >= 2 && n <= 30)) throw new Error('Use 2 to 30 bays');
    const sets = Array.from({ length: n + 1 }, (_, j) => {
      const x = (j * L) / n;
      return [node(x, 0, -W / 2), node(x, 0, W / 2), node(x, H, 0)];
    });
    sets.forEach(([a, b, t], j) => {
      link(a, b);
      link(a, t);
      link(b, t);
      if (j === 0 || j === n) [a, b].forEach(pinned);
      addLoad(t, i.areaLoad * W * (L / n) * (j === 0 || j === n ? 0.5 : 1));
      const next = sets[j + 1];
      if (!next) return;
      link(a, next[0]);
      link(b, next[1]);
      link(t, next[2]);
      link(a, next[2]);
      link(b, next[2]);
      link(a, next[1]);
    });
  } else {
    // Dome: span is the base diameter
    const rings = Math.round(i.baysY);
    const seg = Math.round(i.bays);
    if (!(rings >= 2 && rings <= 8 && seg >= 6 && seg <= 24)) throw new Error('Use 2 to 8 rings and 6 to 24 segments');
    if (H > L / 2) throw new Error('Dome height cannot be more than half its diameter');
    const R = (H * H + (L / 2) ** 2) / (2 * H); // sphere radius
    const edge = Math.asin(Math.min(1, L / 2 / R));
    const apex = node(0, H, 0);
    const levels = Array.from({ length: rings }, (_, r) => {
      const angle = (edge * (r + 1)) / rings;
      return Array.from({ length: seg }, (_, s) => {
        const a = (2 * Math.PI * s) / seg;
        const radius = R * Math.sin(angle);
        const id = node(radius * Math.cos(a), R * Math.cos(angle) - (R - H), radius * Math.sin(a));
        if (r === rings - 1) pinned(id);
        return id;
      });
    });
    const planArea = (Math.PI * (L / 2) ** 2) / (seg * (rings - 1) + 1);
    addLoad(apex, i.areaLoad * planArea);
    levels.forEach((ring, r) => {
      ring.forEach((id, s) => {
        const inner = r === 0 ? apex : levels[r - 1][s];
        link(id, inner);
        if (r > 0) link(id, levels[r - 1][(s + 1) % seg]);
        if (r < rings - 1) {
          link(id, ring[(s + 1) % seg]);
          addLoad(id, i.areaLoad * planArea);
        }
      });
    });
  }

  Object.entries(i.nodeLoads).forEach(([n, f]) => {
    const target = nodes[Number(n) - 1];
    if (target) [f.x, f.y, f.z].forEach((v, k) => (target.load[k] += v || 0));
  });
  return { nodes, members };
}

// Area (mm2) and smallest radius of gyration (mm)
export function sectionProps(i: TrussInput) {
  const { section, b, h, t, tw, fy } = i;
  if (!(b > 0 && h > 0 && t > 0 && fy > 0)) throw new Error('Enter the section sizes and steel strength');
  let A: number;
  let I: number;
  if (section === 'CHS') {
    if (!(2 * t < h)) throw new Error('Wall thickness is too large for the section');
    A = (Math.PI / 4) * (h ** 2 - (h - 2 * t) ** 2);
    I = (Math.PI / 64) * (h ** 4 - (h - 2 * t) ** 4);
  } else if (section === 'RHS') {
    if (!(2 * t < Math.min(b, h))) throw new Error('Wall thickness is too large for the section');
    A = b * h - (b - 2 * t) * (h - 2 * t);
    I = Math.min(b * h ** 3 - (b - 2 * t) * (h - 2 * t) ** 3, h * b ** 3 - (h - 2 * t) * (b - 2 * t) ** 3) / 12;
  } else if (section === 'IBEAM') {
    if (!(tw > 0 && tw < b && 2 * t < h)) throw new Error('Check the flange and web thickness');
    A = 2 * b * t + (h - 2 * t) * tw;
    I = Math.min((b * h ** 3 - (b - tw) * (h - 2 * t) ** 3) / 12, (2 * t * b ** 3 + (h - 2 * t) * tw ** 3) / 12);
  } else {
    if (!(t < Math.min(b, h))) throw new Error('Angle thickness is too large');
    // Two rectangles: horizontal leg b x t and upright leg t x (h - t)
    const parts = [
      { w: b, d: t, x: b / 2, y: t / 2 },
      { w: t, d: h - t, x: t / 2, y: t + (h - t) / 2 },
    ];
    A = parts.reduce((s, p) => s + p.w * p.d, 0);
    const cx = parts.reduce((s, p) => s + p.w * p.d * p.x, 0) / A;
    const cy = parts.reduce((s, p) => s + p.w * p.d * p.y, 0) / A;
    let Ix = 0;
    let Iy = 0;
    let Ixy = 0;
    parts.forEach((p) => {
      const a = p.w * p.d;
      Ix += (p.w * p.d ** 3) / 12 + a * (p.y - cy) ** 2;
      Iy += (p.d * p.w ** 3) / 12 + a * (p.x - cx) ** 2;
      Ixy += a * (p.x - cx) * (p.y - cy);
    });
    I = (Ix + Iy) / 2 - Math.hypot((Ix - Iy) / 2, Ixy);
  }
  return { area: A, r: Math.sqrt(I / A) };
}

// Compression resistance (kN) for slenderness s
function compression(code: Code, A: number, fy: number, s: number) {
  const E = 210000;
  const fe = (Math.PI ** 2 * E) / s ** 2;
  if (code === 'AISC360') {
    const fcr = s <= 4.71 * Math.sqrt(E / fy) ? 0.658 ** (fy / fe) * fy : 0.877 * fe;
    return (0.9 * fcr * A) / 1000;
  }
  if (code === 'EC3') {
    const l = s / (Math.PI * Math.sqrt(E / fy));
    const phi = 0.5 * (1 + 0.49 * (l - 0.2) + l * l);
    return (Math.min(1, 1 / (phi + Math.sqrt(phi * phi - l * l))) * A * fy) / 1000;
  }
  const eta = Math.max(0, (5.5 * (s - 0.2 * Math.PI * Math.sqrt(E / fy))) / 1000);
  const phi = (fy + (eta + 1) * fe) / 2;
  return ((fe * fy) / (phi + Math.sqrt(phi * phi - fe * fy))) * (A / 1000);
}

function solve(K: number[][], F: number[]) {
  const n = F.length;
  const scale = Math.max(1, ...K.map((row, j) => Math.abs(row[j])));
  for (let p = 0; p < n; p++) {
    let best = p;
    for (let r = p + 1; r < n; r++) if (Math.abs(K[r][p]) > Math.abs(K[best][p])) best = r;
    if (Math.abs(K[best][p]) < 1e-9 * scale) throw new Error('This truss is unstable (a mechanism). Change the shape or size.');
    [K[p], K[best]] = [K[best], K[p]];
    [F[p], F[best]] = [F[best], F[p]];
    for (let r = p + 1; r < n; r++) {
      const m = K[r][p] / K[p][p];
      if (!m) continue;
      for (let c = p; c < n; c++) K[r][c] -= m * K[p][c];
      F[r] -= m * F[p];
    }
  }
  const u = new Array(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    let sum = F[r];
    for (let c = r + 1; c < n; c++) sum -= K[r][c] * u[c];
    u[r] = sum / K[r][r];
  }
  return u;
}

export function analyseTruss(i: TrussInput) {
  const { nodes, members } = buildTruss(i);
  const { area, r } = sectionProps(i);
  const bars = members.map(([a, b]) => {
    const d = [nodes[b].x - nodes[a].x, nodes[b].y - nodes[a].y, nodes[b].z - nodes[a].z];
    const length = Math.hypot(...d);
    return { a, b, length, c: d.map((v) => v / length), k: (210000 * area) / (length * 1000) }; // kN/m
  });

  const weightKg = bars.reduce((s, m) => s + m.length, 0) * area * 1e-6 * 7850;
  if (i.selfWeight) {
    const factor = i.code === 'AISC360' ? 1.2 : i.code === 'EC3' ? 1.35 : 1.4;
    bars.forEach((m) => {
      const half = (factor * m.length * area * 1e-6 * 7850 * 9.81) / 2000;
      nodes[m.a].load[1] -= half;
      nodes[m.b].load[1] -= half;
    });
  }

  // Only the free directions go into the equations
  const free: number[] = [];
  nodes.forEach((n, j) => n.fix.forEach((fixed, k) => !fixed && free.push(3 * j + k)));
  const full = Array.from({ length: nodes.length * 3 }, () => new Array(nodes.length * 3).fill(0));
  bars.forEach((m) => {
    const dofs = [0, 1, 2].map((k) => 3 * m.a + k).concat([0, 1, 2].map((k) => 3 * m.b + k));
    const c = [...m.c.map((v) => -v), ...m.c];
    dofs.forEach((p, x) => dofs.forEach((q, y) => (full[p][q] += m.k * c[x] * c[y])));
  });
  const load = nodes.flatMap((n) => n.load);
  if (load.every((v) => v === 0)) throw new Error('Add some load first');
  const solved = solve(free.map((p) => free.map((q) => full[p][q])), free.map((p) => load[p]));
  const u = new Array(load.length).fill(0);
  free.forEach((p, j) => (u[p] = solved[j]));

  const forces = bars.map((m, j) => {
    const force = m.k * m.c.reduce((s, c, k) => s + c * (u[3 * m.b + k] - u[3 * m.a + k]), 0);
    const slenderness = (m.length * 1000) / r;
    const tension = force >= 0;
    const capacity = tension ? ((i.code === 'AISC360' ? 0.9 : 1) * i.fy * area) / 1000 : compression(i.code, area, i.fy, slenderness);
    const ratio = Math.abs(force) / capacity;
    const tooSlender = !tension && Math.abs(force) > 0.01 && slenderness > (i.code === 'BS5950' ? 180 : 200);
    return { id: j + 1, from: m.a + 1, to: m.b + 1, length: m.length, force, capacity, slenderness, ratio, pass: ratio <= 1 && !tooSlender };
  });

  const reactions = nodes
    .map((n, j) => {
      const value = n.fix.map((fixed, k) => (fixed ? full[3 * j + k].reduce((s, v, q) => s + v * u[q], 0) - load[3 * j + k] : 0));
      return { node: j + 1, x: value[0], y: value[1], z: value[2], support: n.fix[1] };
    })
    .filter((x) => x.support);

  const moves = nodes.map((_, j) => [u[3 * j], u[3 * j + 1], u[3 * j + 2]]);
  const deflection = Math.max(...moves.map((v) => Math.hypot(...v))) * 1000;

  return {
    nodes,
    members,
    forces,
    reactions,
    moves,
    deflection,
    weightKg,
    maxRatio: Math.max(...forces.map((f) => f.ratio)),
    pass: forces.every((f) => f.pass),
  };
}