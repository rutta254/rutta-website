// Reinforced concrete column design. Units: m for length, mm for sizes, MPa, kN, kNm.
import { CODES, type Code } from './beamDesign';

export type ColumnShape = 'rectangular' | 'circular';
export interface ColumnInput {
  code: Code; shape: ColumnShape;
  b: number; h: number; length: number; k: number; cover: number; fc: number; fy: number; bar: number;
  Pd: number; Pl: number; Mxd: number; Mxl: number; Myd: number; Myl: number;
}
type Point = { P: number; M: number };

function material(code: Code, fc: number, fy: number) {
  const k1 = Math.max(0.67, 0.85 - 0.0015 * fc);
  const k2 = Math.max(0.67, 0.97 - 0.0025 * fc);
  const beta1 = Math.max(0.65, Math.min(0.85, 0.85 - (0.05 * (fc - 28)) / 7));
  // stress block stress and depth factor, ultimate strain, steel design stress
  return {
    ACI318: { stress: 0.85 * fc, depth: beta1, ecu: 0.003, fs: fy, min: 1, max: 8 },
    EC2: { stress: (0.85 * fc) / 1.5, depth: 0.8, ecu: 0.0035, fs: fy / 1.15, min: 0.2, max: 4 },
    BS8110: { stress: 0.45 * fc, depth: 0.9, ecu: 0.0035, fs: 0.95 * fy, min: 0.4, max: 6 },
    IS456: { stress: (0.36 / 0.84) * fc, depth: 0.84, ecu: 0.0035, fs: 0.87 * fy, min: 0.8, max: 4 },
    AS3600: { stress: k1 * fc, depth: k2, ecu: 0.003, fs: fy, min: 1, max: 4 },
    CSA: { stress: k1 * 0.65 * fc, depth: k2, ecu: 0.0035, fs: 0.85 * fy, min: 1, max: 8 },
  }[code];
}

export function barLayout(i: ColumnInput, tie: number, nx: number, ny: number) {
  const edge = i.cover + tie + i.bar / 2;
  if (i.shape === 'circular') {
    const r = i.b / 2 - edge;
    return Array.from({ length: nx }, (_, n) => ({ x: r * Math.cos((2 * Math.PI * n) / nx), y: r * Math.sin((2 * Math.PI * n) / nx) }));
  }
  const xs = i.b / 2 - edge;
  const ys = i.h / 2 - edge;
  const bars: { x: number; y: number }[] = [];
  for (let n = 0; n < nx; n++) {
    const x = -xs + (2 * xs * n) / (nx - 1);
    bars.push({ x, y: -ys }, { x, y: ys });
  }
  for (let n = 1; n < ny - 1; n++) {
    const y = -ys + (2 * ys * n) / (ny - 1);
    bars.push({ x: -xs, y }, { x: xs, y });
  }
  return bars;
}

export function designColumn(i: ColumnInput) {
  const need = (ok: boolean, message: string) => {
    if (!ok) throw new Error(message);
  };
  const circle = i.shape === 'circular';
  const h = circle ? i.b : i.h;
  need(i.b >= 150 && h >= 150 && i.b <= 2000 && h <= 2000, 'Column sizes must be 150 to 2000 mm');
  need(i.length > 0 && i.k > 0 && i.cover > 0 && i.bar >= 10, 'Enter the length, effective length factor, cover and a bar of 10 mm or more');
  need(i.fc >= 20 && i.fc <= 50 && i.fy >= 250 && i.fy <= 600, 'Use concrete of 20 to 50 MPa and steel of 250 to 600 MPa');
  need([i.Pd, i.Pl, i.Mxd, i.Mxl, i.Myd, i.Myl].every(Number.isFinite) && i.Pd >= 0 && i.Pl >= 0, 'Enter all the loads (use 0 if none)');

  const { code } = i;
  const m = material(code, i.fc, i.fy);
  const rules = CODES[code];
  const factored = (d: number, l: number) => Math.max(rules.deadOnly * Math.abs(d), rules.dead * Math.abs(d) + rules.live * Math.abs(l));
  const P = factored(i.Pd, i.Pl);
  const Ag = circle ? (Math.PI * i.b ** 2) / 4 : i.b * h;

  const tie = code === 'ACI318' ? (i.bar > 32 ? 12 : 10) : [8, 10, 12].find((t) => t >= i.bar / 4) ?? 12;
  const least = circle ? i.b : Math.min(i.b, h);
  const db = i.bar;
  const tieLimit = {
    ACI318: Math.min(16 * db, 48 * tie, least),
    EC2: Math.min(20 * db, least, 400),
    BS8110: 12 * db,
    IS456: Math.min(16 * db, least, 300),
    AS3600: Math.min(15 * db, least, 300),
    CSA: Math.min(16 * db, 48 * tie, least),
  }[code];
  const tieSpacing = Math.floor(tieLimit / 25) * 25;

  // Slenderness, with an added moment P x e for slender columns
  const le = i.k * i.length * 1000;
  const radius = circle ? 0.25 : code === 'ACI318' || code === 'AS3600' || code === 'CSA' ? 0.3 : 0.289;
  const stress0 = Math.max((P * 1000) / (Ag * m.stress), 0.01);
  const slenderness = code === 'BS8110' || code === 'IS456' ? le / least : le / (radius * least);
  const shortLimit = { ACI318: 22, EC2: Math.min(40, 10.8 / Math.sqrt(stress0)), BS8110: 15, IS456: 12, AS3600: 25, CSA: 22 }[code];
  const slender = slenderness > shortLimit;

  const design = (depth: number, moment: number) => {
    const e =
      code === 'ACI318' || code === 'CSA' ? 15 + 0.03 * depth
      : code === 'EC2' ? Math.max(20, depth / 30)
      : code === 'BS8110' ? Math.min(20, 0.05 * depth)
      : code === 'IS456' ? Math.max(20, (i.length * 1000) / 500 + depth / 30)
      : 0.05 * depth;
    const added = slender ? (le * le) / (2000 * depth) : 0;
    return Math.max(moment, (P * e) / 1000) + (P * added) / 1000;
  };
  let Mx = design(h, factored(i.Mxd, i.Mxl));
  let My = design(i.b, factored(i.Myd, i.Myl));
  if (circle) {
    Mx = design(i.b, Math.hypot(factored(i.Mxd, i.Mxl), factored(i.Myd, i.Myl)));
    My = 0;
  }

  const barArea = (Math.PI * db ** 2) / 4;

  // Axial load and moment pairs as the neutral axis moves down the section
  const curve = (bars: { x: number; y: number }[], axis: 'x' | 'y') => {
    const D = axis === 'x' ? h : i.b;
    const width = axis === 'x' ? i.b : h;
    const As = bars.length * barArea;
    const Pmax = {
      ACI318: 0.52 * (0.85 * i.fc * (Ag - As) + i.fy * As),
      EC2: m.stress * (Ag - As) + Math.min(m.fs, 400) * As,
      BS8110: 0.4 * i.fc * (Ag - As) + 0.75 * i.fy * As,
      IS456: 0.4 * i.fc * (Ag - As) + 0.67 * i.fy * As,
      AS3600: 0.65 * (m.stress * (Ag - As) + i.fy * As),
      CSA: Math.min(0.8, 0.2 + 0.002 * least) * (m.stress * (Ag - As) + m.fs * As),
    }[code] / 1000;
    const points: Point[] = [{ P: (-(code === 'ACI318' ? 0.9 : code === 'AS3600' ? 0.85 : 1) * m.fs * As) / 1000, M: 0 }];
    for (let n = 1; n <= 120; n++) {
      const c = D * 0.02 * 1.047 ** n;
      const a = Math.min(D, m.depth * c);
      let N = 0;
      let M = 0;
      if (circle) {
        const t = a / 60;
        for (let s = 0; s < 60; s++) {
          const y = (s + 0.5) * t;
          const force = m.stress * 2 * Math.sqrt(Math.max(0, (D / 2) ** 2 - (D / 2 - y) ** 2)) * t;
          N += force;
          M += force * (D / 2 - y);
        }
      } else {
        N = m.stress * a * width;
        M = N * (D / 2 - a / 2);
      }
      let tension = 0;
      for (const bar of bars) {
        const y = D / 2 + (axis === 'x' ? bar.y : bar.x);
        const strain = (m.ecu * (c - y)) / c;
        const force = (Math.max(-m.fs, Math.min(m.fs, 200000 * strain)) - (y <= a ? m.stress : 0)) * barArea;
        N += force;
        M += force * (D / 2 - y);
        tension = Math.max(tension, -strain);
      }
      const extra = Math.max(0, tension - m.fs / 200000) / 0.003;
      const phi =
        code === 'ACI318' ? Math.min(0.9, 0.65 + 0.25 * extra)
        : code === 'AS3600' ? Math.min(0.85, 0.65 + 0.2 * extra)
        : 1;
      points.push({ P: (phi * N) / 1000, M: (phi * M) / 1e6 });
    }
    points.push({ P: Pmax, M: 0 });
    return { Pmax, points: points.map((p) => ({ P: Math.min(p.P, Pmax), M: Math.max(0, p.M) })) };
  };

  const capacity = (points: Point[]) => {
    let best = Infinity;
    for (let n = 1; n < points.length; n++) {
      const a = points[n - 1];
      const z = points[n];
      if (a.P !== z.P && P >= Math.min(a.P, z.P) && P <= Math.max(a.P, z.P)) best = Math.min(best, a.M + ((P - a.P) / (z.P - a.P)) * (z.M - a.M));
    }
    return Number.isFinite(best) ? best : 0;
  };

  // Every bar arrangement that fits, lightest first
  const clear = Math.max(25, db);
  const layouts: [number, number][] = [];
  if (circle) {
    for (let n = 6; n <= 24; n++) if ((Math.PI * (i.b - 2 * i.cover - 2 * tie - db)) / n - db >= clear) layouts.push([n, 0]);
  } else {
    const fits = (size: number, n: number) => (size - 2 * i.cover - 2 * tie - db) / (n - 1) - db >= clear;
    for (let nx = 2; nx <= 8; nx++) for (let ny = 2; ny <= 8; ny++) if (fits(i.b, nx) && fits(h, ny)) layouts.push([nx, ny]);
  }
  need(layouts.length > 0, 'These bars do not fit in the section');
  const total = ([nx, ny]: [number, number]) => (circle ? nx : 2 * nx + 2 * ny - 4);
  layouts.sort((a, z) => total(a) - total(z) || Math.abs(a[0] - a[1]) - Math.abs(z[0] - z[1]));

  const evaluate = ([nx, ny]: [number, number]) => {
    const bars = barLayout(i, tie, nx, ny);
    const As = bars.length * barArea;
    const x = curve(bars, 'x');
    const y = circle ? x : curve(bars, 'y');
    const MRx = capacity(x.points);
    const MRy = capacity(y.points);
    const load = P / x.Pmax;
    const alpha = load <= 0.1 ? 1 : load <= 0.7 ? 1 + (load - 0.1) / 1.2 : 1.5 + (load - 0.7) / 0.6;
    const ratio = load > 1 || MRx <= 0 || MRy <= 0 ? 9.99 : circle ? Mx / MRx : (Mx / MRx) ** alpha + (My / MRy) ** alpha;
    const percent = (100 * As) / Ag;
    const minimum = code === 'EC2' ? Math.max(m.min, (10 * P) / ((m.fs * Ag) / 1000)) : m.min;
    const pass = ratio <= 1 && percent >= minimum && percent <= m.max;
    return { nx, ny, bars, As, percent, minimum, maximum: m.max, Pmax: x.Pmax, MRx, MRy, ratio, curve: x.points, pass };
  };

  let chosen = evaluate(layouts[0]);
  for (const layout of layouts.slice(1)) {
    if (chosen.pass) break;
    chosen = evaluate(layout);
  }

  const problems: string[] = [];
  if (!chosen.pass) problems.push('No arrangement of these bars works. Use a bigger section or larger bars.');
  if (le / least > 30) problems.push('The column is too slender. Use a bigger section or shorten it.');

  const tieLength = circle ? Math.PI * (i.b - 2 * i.cover) : 2 * (i.b - 2 * i.cover) + 2 * (h - 2 * i.cover);
  const tieCount = Math.floor((i.length * 1000) / tieSpacing) + 1;
  const steelKg = (chosen.As * i.length * 1000 + ((Math.PI * tie ** 2) / 4) * tieCount * (tieLength + 20 * tie)) * 7850e-9;

  return { ...chosen, P, Mx, My, tie, tieSpacing, tieCount, slender, slenderness, shortLimit, problems, steelKg, concrete: (Ag * i.length) / 1e6 };
}

// Smallest square or circular size, in 25 mm steps, that works
export function suggestSize(input: ColumnInput) {
  for (let size = 200; size <= 1200; size += 25) {
    try {
      if (!designColumn({ ...input, b: size, h: size }).problems.length) return size;
    } catch {
      // too small for these bars
    }
  }
  return null;
}