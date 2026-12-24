// Reinforced concrete slab design, per metre width. Units: m for spans, mm for sizes, MPa, kN/m2, kNm/m.
import { CODES, type Code } from './beamDesign';

export type SlabType = 'one_way' | 'two_way' | 'flat';
export type SlabSupport = 'simple' | 'fixed' | 'cantilever';
export interface SlabInput {
  code: Code; type: SlabType; support: SlabSupport;
  lx: number; ly: number; finishes: number; live: number;
  h: number; cover: number; fc: number; fy: number; bar: number; colX: number; colY: number;
}
export interface SlabSteel { where: string; face: 'top' | 'bottom'; dir: 'x' | 'y'; moment: number; area: number; spacing: number }
export interface Check { name: string; demand: number; limit: number; unit: string }

export function designSlab(i: SlabInput) {
  const need = (ok: boolean, message: string) => {
    if (!ok) throw new Error(message);
  };
  const flat = i.type === 'flat';
  const two = i.type === 'two_way';
  const support: SlabSupport = flat ? 'fixed' : two && i.support === 'cantilever' ? 'simple' : i.support;
  need(i.lx > 0 && i.lx <= 15 && (i.type === 'one_way' || (i.ly >= i.lx && i.ly <= 15)), 'Enter spans up to 15 m, with Ly not shorter than Lx');
  need(i.finishes >= 0 && i.live >= 0, 'Loads cannot be blank or negative');
  need(i.h >= 75 && i.h <= 600 && i.cover > 0 && i.bar >= 6, 'Use a thickness of 75 to 600 mm, with cover and bar size');
  need(i.fc >= 20 && i.fc <= 50 && i.fy >= 250 && i.fy <= 600, 'Use concrete of 20 to 50 MPa and steel of 250 to 600 MPa');
  if (two) need(i.ly / i.lx <= 2, 'Ly is more than twice Lx: design it as a one-way slab');
  if (flat) need(i.ly / i.lx <= 2 && i.colX > 0 && i.colY > 0, 'A flat plate needs column sizes and Ly no more than twice Lx');

  const { code, h, fc, fy, lx, ly } = i;
  const dx = h - i.cover - i.bar / 2;
  const dy = dx - i.bar; // second layer
  need(dy > 40, 'The slab is too thin for this cover and bar');

  const rules = CODES[code];
  const dead = i.finishes + (24 * h) / 1000;
  const w = Math.max(rules.deadOnly * dead, rules.dead * dead + rules.live * i.live);

  const k2 = Math.max(0.67, 0.97 - 0.0025 * fc);
  const k1 = Math.max(0.67, 0.85 - 0.0015 * fc);
  // stress block stress, depth factor, capacity factor, steel stress, neutral axis limit
  const [stress, lambda, phi, fs, limit] = {
    ACI318: [0.85 * fc, Math.max(0.65, Math.min(0.85, 0.85 - (0.05 * (fc - 28)) / 7)), 0.9, fy, 0.375],
    EC2: [(0.85 * fc) / 1.5, 0.8, 1, fy / 1.15, 0.45],
    BS8110: [0.45 * fc, 0.9, 1, 0.95 * fy, 0.5],
    IS456: [(0.36 / 0.84) * fc, 0.84, 1, 0.87 * fy, fy <= 415 ? 0.48 : 0.46],
    AS3600: [k1 * fc, k2, 0.85, fy, 0.36],
    CSA: [k1 * 0.65 * fc, k2, 1, 0.85 * fy, 700 / (700 + fy)],
  }[code];
  const minArea = (d: number) =>
    ({
      ACI318: 1.8 * h,
      EC2: Math.max((0.26 * 0.3 * fc ** (2 / 3)) / fy, 0.0013) * 1000 * d,
      BS8110: 1.3 * h,
      IS456: (fy >= 415 ? 1.2 : 1.5) * h,
      AS3600: ((0.2 * (h / d) ** 2 * 0.6 * Math.sqrt(fc)) / fy) * 1000 * d,
      CSA: 2 * h,
    })[code];
  const maxSpacing = {
    ACI318: Math.min(2 * h, 450), EC2: Math.min(3 * h, 400), BS8110: Math.min(3 * dx, 300),
    IS456: Math.min(3 * dx, 300), AS3600: Math.min(2 * h, 300), CSA: Math.min(3 * h, 500),
  }[code];

  // Design moments
  const cases: [string, 'top' | 'bottom', 'x' | 'y', number][] = [];
  if (flat) {
    const strip = 0.5 * lx;
    for (const dir of ['x', 'y'] as const) {
      const span = dir === 'x' ? lx - i.colX / 1000 : ly - i.colY / 1000;
      const across = dir === 'x' ? ly : lx;
      need(span > 0, 'The columns are larger than the span');
      const M0 = (w * across * span ** 2) / 8;
      cases.push(
        [`Column strip, top, along ${dir.toUpperCase()}`, 'top', dir, (0.65 * 0.75 * M0) / strip],
        [`Column strip, bottom, along ${dir.toUpperCase()}`, 'bottom', dir, (0.35 * 0.6 * M0) / strip],
        [`Middle strip, top, along ${dir.toUpperCase()}`, 'top', dir, (0.65 * 0.25 * M0) / (across - strip)],
        [`Middle strip, bottom, along ${dir.toUpperCase()}`, 'bottom', dir, (0.35 * 0.4 * M0) / (across - strip)]
      );
    }
  } else {
    const wx = two ? (w * ly ** 4) / (lx ** 4 + ly ** 4) : w;
    const strips: ['x' | 'y', number][] = [['x', wx * lx * lx]];
    if (two) strips.push(['y', (w - wx) * ly * ly]);
    for (const [dir, wl2] of strips) {
      const name = `along ${dir.toUpperCase()}`;
      if (support === 'simple') cases.push([`Bottom, ${name}`, 'bottom', dir, wl2 / 8]);
      else if (support === 'cantilever') cases.push([`Top, ${name}`, 'top', dir, wl2 / 2]);
      else cases.push([`Top at supports, ${name}`, 'top', dir, wl2 / 12], [`Bottom mid-span, ${name}`, 'bottom', dir, wl2 / 24]);
    }
    // Distribution steel across a one-way slab
    if (!two) cases.push(['Distribution bars, along Y', support === 'cantilever' ? 'top' : 'bottom', 'y', 0]);
  }

  const problems: string[] = [];
  const barArea = (Math.PI * i.bar ** 2) / 4;
  const steel: SlabSteel[] = cases.map(([where, face, dir, moment]) => {
    const d = dir === 'x' ? dx : dy;
    const root = d * d - (2 * moment * 1e6) / (phi * stress * 1000);
    const a = d - Math.sqrt(Math.max(0, root));
    if (root < 0 || a / lambda / d > limit) problems.push(`${where}: moment too high. Make the slab thicker.`);
    const required = Math.max((stress * 1000 * a) / fs, minArea(d));
    const wanted = Math.floor(Math.min((barArea * 1000) / required, maxSpacing) / 25) * 25;
    if (wanted < 75) problems.push(`${where}: bars would be closer than 75 mm. Use larger bars.`);
    const spacing = Math.max(75, wanted);
    return { where, face, dir, moment, area: (barArea * 1000) / spacing, spacing };
  });

  // Concrete shear stress without links
  const beamShear = (area: number, d: number) => {
    const root = Math.sqrt(fc);
    const rho = Math.min(0.02, area / (1000 * d));
    if (code === 'ACI318') return 0.75 * 0.17 * root;
    if (code === 'EC2') {
      const k = Math.min(2, 1 + Math.sqrt(200 / d));
      return Math.max(0.12 * k * Math.cbrt(100 * rho * fc), 0.035 * k ** 1.5 * root);
    }
    if (code === 'BS8110') return (0.79 * Math.cbrt(100 * rho) * Math.max(0.67, (400 / d) ** 0.25) * Math.cbrt(Math.min(fc, 40) / 25)) / 1.25;
    if (code === 'IS456') {
      const beta = Math.max(1, (0.8 * fc) / (689 * rho));
      const tc = (0.85 * Math.sqrt(0.8 * fc) * (Math.sqrt(1 + 5 * beta) - 1)) / (6 * beta);
      return tc * Math.max(1, Math.min(1.3, 1.6 - 0.002 * h));
    }
    const dv = Math.max(0.72 * h, 0.9 * d);
    if (code === 'AS3600') return 0.75 * Math.min(200 / (1000 + 1.3 * dv), 0.1) * root * (dv / d);
    return 0.65 * (h <= 350 ? 0.21 : 230 / (1000 + dv)) * root * (dv / d);
  };

  const checks: Check[] = [];
  const mainArea = Math.max(...steel.filter((s) => s.dir === 'x').map((s) => s.area));
  const shear = flat ? (w * (ly - i.colY / 1000)) / 2 : w * lx * (support === 'cantilever' ? 1 : 0.5);
  checks.push({ name: 'One-way shear', demand: shear, limit: beamShear(mainArea, dx) * dx, unit: 'kN/m' });

  if (flat) {
    const d = (dx + dy) / 2;
    const [c1, c2] = [i.colX, i.colY];
    const ratio = Math.max(c1, c2) / Math.min(c1, c2);
    const top = steel.filter((s) => s.face === 'top' && s.where.startsWith('Column'));
    const area = (top[0].area + top[1].area) / 2;
    let u: number;
    let inside: number; // mm2 inside the control perimeter
    let v: number;
    let factor = 1;
    if (code === 'EC2') {
      u = 2 * (c1 + c2) + 4 * Math.PI * d;
      inside = c1 * c2 + 4 * d * (c1 + c2) + 4 * Math.PI * d * d;
      v = beamShear(area, d);
      factor = 1.15;
    } else if (code === 'BS8110') {
      u = 2 * (c1 + c2) + 12 * d;
      inside = (c1 + 3 * d) * (c2 + 3 * d);
      v = beamShear(area, d);
      factor = 1.15;
    } else {
      u = 2 * (c1 + c2 + 2 * d);
      inside = (c1 + d) * (c2 + d);
      const root = Math.sqrt(fc);
      v =
        code === 'ACI318' ? 0.75 * root * Math.min(0.33, 0.17 * (1 + 2 / ratio), 0.083 * ((40 * d) / u + 2))
        : code === 'IS456' ? 0.25 * root * Math.min(1, 0.5 + 1 / ratio)
        : code === 'AS3600' ? 0.7 * root * Math.min(0.34, 0.17 * (1 + 2 / ratio))
        : 0.65 * root * Math.min(0.38, 0.19 * (1 + 2 / ratio), 0.19 + (4 * d) / u);
    }
    const V = factor * w * Math.max(0, lx * ly - inside / 1e6);
    checks.push({ name: 'Punching shear at columns', demand: V, limit: (v * u * d) / 1000, unit: 'kN' });
  }
  checks.forEach((c) => {
    if (c.demand > c.limit) problems.push(`${c.name} fails. Make the slab thicker${flat ? ' or the columns bigger' : ''}.`);
  });

  // Span-to-thickness guide for deflection
  const span = flat ? (ly - i.colY / 1000) * 1000 : lx * 1000;
  const divisor = flat ? 30 : two ? (support === 'fixed' ? 33 : 25) : support === 'simple' ? 20 : support === 'fixed' ? 28 : 10;
  const minThickness = Math.max(flat ? 125 : 100, span / divisor);

  const area = lx * (i.type === 'one_way' ? 1 : ly);
  // Rough steel weight: each layer over the whole panel, top steel near supports only
  const average = (face: string, dir: string) => {
    const set = steel.filter((s) => s.face === face && s.dir === dir);
    return set.length ? set.reduce((sum, s) => sum + s.area, 0) / set.length : 0;
  };
  const steelKg =
    (['x', 'y'] as const).reduce(
      (sum, dir) => sum + average('bottom', dir) + average('top', dir) * (support === 'cantilever' ? 1 : 0.5),
      0
    ) * area * 7850e-6;

  return { w, dx, steel, checks, problems, minThickness, steelKg, concrete: (area * h) / 1000, area, support };
}

export function suggestThickness(input: SlabInput) {
  for (let h = 100; h <= 500; h += 10) {
    try {
      const r = designSlab({ ...input, h });
      if (!r.problems.length && h >= r.minThickness) return h;
    } catch {
      // too thin to calculate
    }
  }
  return null;
}