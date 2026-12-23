// Column section analysis by strain compatibility with a rectangular concrete stress block.
// Units: mm, MPa, kN, kNm. Compression is positive.

export type Code = 'ACI318' | 'EC2' | 'BS8110';
export type Shape = 'rectangular' | 'circular' | 'encased_i' | 'encased_t';

export interface ColumnInput {
  code: Code;
  shape: Shape;
  b: number; h: number; length: number; k: number; cover: number;
  fc: number; fy: number; fys: number;
  barDiam: number; tieDiam: number; nx: number; ny: number; nCircle: number;
  ds: number; bf: number; tw: number; tf: number;
  Pu: number; Mux: number; Muy: number; Vu: number;
}

// Steel plates of the encased profile, centred on the section (x right, y down)
export function plates(i: ColumnInput) {
  if (i.shape !== 'encased_i' && i.shape !== 'encased_t') return [];
  const top = { x: -i.bf / 2, y: -i.ds / 2, w: i.bf, h: i.tf };
  const bottom = { x: -i.bf / 2, y: i.ds / 2 - i.tf, w: i.bf, h: i.tf };
  const webHeight = i.shape === 'encased_i' ? i.ds - 2 * i.tf : i.ds - i.tf;
  const web = { x: -i.tw / 2, y: -i.ds / 2 + i.tf, w: i.tw, h: webHeight };
  return i.shape === 'encased_i' ? [top, web, bottom] : [top, web];
}

// Bar centres, measured from the section centre
export function barPositions(i: ColumnInput) {
  const edge = i.cover + i.tieDiam + i.barDiam / 2;
  if (i.shape === 'circular') {
    const r = i.b / 2 - edge;
    const n = Math.round(i.nCircle);
    return Array.from({ length: n }, (_, j) => ({
      x: r * Math.cos((2 * Math.PI * j) / n),
      y: r * Math.sin((2 * Math.PI * j) / n),
    }));
  }
  const xs = i.b / 2 - edge;
  const ys = i.h / 2 - edge;
  const nx = Math.round(i.nx);
  const ny = Math.round(i.ny);
  const bars: { x: number; y: number }[] = [];
  for (let j = 0; j < nx; j++) {
    const x = -xs + (2 * xs * j) / (nx - 1);
    bars.push({ x, y: -ys }, { x, y: ys });
  }
  for (let j = 1; j < ny - 1; j++) {
    const y = -ys + (2 * ys * j) / (ny - 1);
    bars.push({ x: -xs, y }, { x: xs, y });
  }
  return bars;
}

function validate(i: ColumnInput) {
  const need = (ok: boolean, message: string) => {
    if (!ok) throw new Error(message);
  };
  const circle = i.shape === 'circular';
  need(i.b > 0 && (circle || i.h > 0), 'Enter the section size');
  need(i.length > 0 && i.k > 0, 'Enter the column length and effective length factor');
  need(i.cover > 0 && i.barDiam > 0 && i.tieDiam > 0, 'Enter cover, bar size and tie size');
  need(i.fc > 0 && i.fc <= 50, 'Concrete strength must be above 0 and no more than 50 MPa');
  need(i.fy > 0, 'Enter the bar strength');
  need([i.Pu, i.Mux, i.Muy, i.Vu].every(Number.isFinite), 'Enter all four loads (use 0 if none)');
  need(i.Pu >= 0, 'Pu must be compression (0 or more)');
  if (circle) need(i.nCircle >= 6, 'Use at least 6 bars in a circular column');
  else need(i.nx >= 2 && i.ny >= 2, 'Use at least 2 bars on each face');
  const edge = i.cover + i.tieDiam + i.barDiam;
  need(Math.min(i.b, circle ? i.b : i.h) > 2 * edge, 'The bars do not fit in this section');
  if (i.shape.startsWith('encased')) {
    need(i.fys > 0 && i.tw > 0 && i.tf > 0 && i.bf > i.tw && i.ds > 2 * i.tf, 'Check the steel profile sizes');
    need(i.bf <= i.b - 2 * edge && i.ds <= i.h - 2 * edge, 'The steel profile clashes with the bars');
  }
}

type Fibre = { pos: number; area: number; kind: 'concrete' | 'bar' | 'steel' };

export function analyseColumn(i: ColumnInput) {
  validate(i);
  const circle = i.shape === 'circular';
  const h = circle ? i.b : i.h;
  const aci = i.code === 'ACI318';
  const ec = i.code === 'EC2';
  const ecu = aci ? 0.003 : 0.0035;
  const block = aci ? Math.max(0.65, Math.min(0.85, 0.85 - (0.05 * (i.fc - 28)) / 7)) : ec ? 0.8 : 0.9;
  const fcd = aci ? 0.85 * i.fc : ec ? (0.85 * i.fc) / 1.5 : 0.45 * i.fc;
  const fyd = aci ? i.fy : ec ? i.fy / 1.15 : 0.95 * i.fy;
  const fsd = aci ? i.fys : ec ? i.fys : i.fys / 1.05;

  const barArea = (Math.PI * i.barDiam ** 2) / 4;
  const bars = barPositions(i);
  const steel = plates(i);
  const Ast = bars.length * barArea;
  const Ass = steel.reduce((sum, p) => sum + p.w * p.h, 0);
  const Ag = circle ? (Math.PI * i.b ** 2) / 4 : i.b * h;
  const Ac = Ag - Ast - Ass;

  // Squash load limit
  const Pmax = aci
    ? (0.8 * 0.65 * (0.85 * i.fc * Ac + i.fy * Ast + i.fys * Ass)) / 1000
    : ec
    ? (fcd * Ac + Math.min(fyd, 400) * Ast + Math.min(fsd, 400) * Ass) / 1000
    : (0.4 * i.fc * Ac + 0.8 * i.fy * Ast + 0.8 * fsd * Ass) / 1000;

  // Capacity curve for bending in one direction. flip: compress the opposite face.
  const curve = (axis: 'x' | 'y', flip: boolean) => {
    const depth = axis === 'x' ? h : i.b;
    const sign = flip ? -1 : 1;
    const at = (p: { x: number; y: number }) => sign * (axis === 'x' ? p.y : p.x) + depth / 2;
    const fibres: Fibre[] = [];
    const n = 200;
    for (let j = 0; j < n; j++) {
      const t = depth / n;
      const pos = (j + 0.5) * t;
      const width = circle ? 2 * Math.sqrt(Math.max(0, (depth / 2) ** 2 - (pos - depth / 2) ** 2)) : axis === 'x' ? i.b : h;
      fibres.push({ pos, area: width * t, kind: 'concrete' });
    }
    bars.forEach((bar) => fibres.push({ pos: at(bar), area: barArea, kind: 'bar' }));
    steel.forEach((p) => {
      const m = 20;
      for (let u = 0; u < m; u++) {
        const centre = axis === 'x' ? { x: 0, y: p.y + ((u + 0.5) * p.h) / m } : { x: p.x + ((u + 0.5) * p.w) / m, y: 0 };
        fibres.push({ pos: at(centre), area: (p.w * p.h) / m, kind: 'steel' });
      }
    });

    const points = [{ P: -(fyd * Ast + fsd * Ass) * (aci ? 0.9 : 1) / 1000, M: 0 }];
    for (let j = 1; j <= 160; j++) {
      const c = depth * 0.02 * 1.035 ** j; // neutral axis depth
      let P = 0;
      let M = 0;
      let tension = 0;
      for (const f of fibres) {
        const strain = (ecu * (c - f.pos)) / c;
        const inBlock = f.pos <= block * c;
        let stress = 0;
        if (f.kind === 'concrete') stress = inBlock ? fcd : 0;
        else {
          const limit = f.kind === 'bar' ? fyd : fsd;
          stress = Math.max(-limit, Math.min(limit, 200000 * strain)) - (inBlock ? fcd : 0);
          if (f.kind === 'bar') tension = Math.max(tension, -strain);
        }
        P += stress * f.area;
        M += stress * f.area * (depth / 2 - f.pos);
      }
      const yieldStrain = fyd / 200000;
      const phi = aci ? Math.max(0.65, Math.min(0.9, 0.65 + (0.25 * (tension - yieldStrain)) / 0.003)) : 1;
      points.push({ P: (phi * P) / 1000, M: (phi * M) / 1e6 });
    }
    points.push({ P: Pmax, M: 0 });
    return points.map((p) => ({ P: Math.min(p.P, Pmax), M: Math.max(0, p.M) }));
  };

  // Smallest moment capacity found at the applied axial load
  const capacityAt = (points: { P: number; M: number }[], P: number) => {
    let best = Infinity;
    for (let j = 1; j < points.length; j++) {
      const a = points[j - 1];
      const z = points[j];
      if (a.P !== z.P && P >= Math.min(a.P, z.P) && P <= Math.max(a.P, z.P)) {
        best = Math.min(best, a.M + ((P - a.P) / (z.P - a.P)) * (z.M - a.M));
      }
    }
    return Number.isFinite(best) ? best : 0;
  };
  const worst = (axis: 'x' | 'y') => {
    const one = curve(axis, false);
    const two = curve(axis, true);
    return capacityAt(one, i.Pu) <= capacityAt(two, i.Pu) ? one : two;
  };

  const curveX = worst('x');
  const curveY = worst('y');
  const MRx = capacityAt(curveX, i.Pu);
  const MRy = capacityAt(curveY, i.Pu);

  const minMoment = (depth: number) => {
    const e = aci ? 15 + 0.03 * depth : ec ? Math.max(20, depth / 30) : Math.min(20, 0.05 * depth);
    return (i.Pu * e) / 1000;
  };
  const Mx = Math.max(Math.abs(i.Mux), minMoment(h));
  const My = Math.max(Math.abs(i.Muy), minMoment(i.b));

  const load = i.Pu / Pmax;
  const alpha = circle ? 2 : load <= 0.1 ? 1 : load <= 0.7 ? 1 + (load - 0.1) / 1.2 : 1.5 + (load - 0.7) / 0.6;
  const biaxial = MRx > 0 && MRy > 0 && load <= 1 ? (Mx / MRx) ** alpha + (My / MRy) ** alpha : 9.99;

  const least = circle ? i.b : Math.min(i.b, h);
  const lengthMm = i.k * i.length * 1000;
  const slenderness = i.code === 'BS8110' ? lengthMm / least : lengthMm / ((circle ? 0.25 : 0.289) * least);
  const n = Math.max(i.Pu * 1000 / (Ag * fcd), 0.01);
  const slenderLimit = aci ? 22 : ec ? Math.min(40, 10.8 / Math.sqrt(n)) : 15;

  const d = h - i.cover - i.tieDiam - i.barDiam / 2;
  const width = circle ? 0.8 * i.b : i.b;
  const rho = Math.min(0.02, Ast / 2 / (i.b * d));
  const vc = aci
    ? 0.75 * 0.17 * Math.sqrt(i.fc)
    : ec
    ? Math.max(0.12 * Math.min(2, 1 + Math.sqrt(200 / d)) * Math.cbrt(100 * rho * i.fc), 0.035 * Math.sqrt(i.fc))
    : (0.79 * Math.cbrt(Math.min(3, 100 * rho)) * Math.max(1, (400 / d) ** 0.25) * Math.cbrt(Math.min(i.fc, 40) / 25)) / 1.25;

  const percent = (100 * Ast) / Ag;
  const minSteel = aci ? 1 : ec ? Math.max(0.2, (10 * i.Pu) / ((fyd * Ag) / 1000)) : 0.4;
  const maxSteel = aci ? 8 : ec ? 4 : 6;

  const check = (name: string, demand: number, limit: number, unit: string, pass = demand <= limit) => ({
    name, unit, pass,
    demand: Number(demand.toFixed(2)),
    limit: Number(limit.toFixed(2)),
  });
  const checks = [
    check('Axial load', i.Pu, Pmax, 'kN'),
    check('Moment about X', Mx, MRx, 'kNm'),
    check('Moment about Y', My, MRy, 'kNm'),
    check('Combined biaxial ratio', biaxial, 1, ''),
    check('Shear (concrete only)', Math.abs(i.Vu), (vc * width * d) / 1000, 'kN'),
    check('Slenderness (short column limit)', slenderness, slenderLimit, ''),
    check('Minimum bar steel', minSteel, percent, '%'),
    check('Maximum bar steel', percent, maxSteel, '%'),
  ];

  return {
    checks,
    pass: checks.every((c) => c.pass),
    slender: slenderness > slenderLimit,
    curveX,
    curveY,
    applied: { x: { M: Mx, P: i.Pu }, y: { M: My, P: i.Pu } },
    areas: { concrete: Ac, bars: Ast, profile: Ass },
  };
}