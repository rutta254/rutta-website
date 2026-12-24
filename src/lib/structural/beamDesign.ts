// Reinforced concrete rectangular beam design. Units: m for span, mm for sizes, MPa, kN, kNm.

export type Code = 'ACI318' | 'EC2' | 'BS8110' | 'IS456' | 'AS3600' | 'CSA';
export type Support = 'simple' | 'fixed' | 'cantilever';

export const CODES: Record<Code, { name: string; dead: number; live: number; deadOnly: number; cube: boolean }> = {
  ACI318: { name: 'ACI 318', dead: 1.2, live: 1.6, deadOnly: 1.4, cube: false },
  EC2: { name: 'Eurocode 2', dead: 1.35, live: 1.5, deadOnly: 1.35, cube: false },
  BS8110: { name: 'BS 8110', dead: 1.4, live: 1.6, deadOnly: 1.4, cube: true },
  IS456: { name: 'IS 456', dead: 1.5, live: 1.5, deadOnly: 1.5, cube: true },
  AS3600: { name: 'AS 3600', dead: 1.2, live: 1.5, deadOnly: 1.35, cube: false },
  CSA: { name: 'CSA A23.3', dead: 1.25, live: 1.5, deadOnly: 1.4, cube: false },
};

export interface BeamInput {
  code: Code; support: Support;
  span: number; dead: number; live: number;
  b: number; h: number; cover: number; fc: number; fy: number; bar: number; link: number;
}

export interface Steel { where: string; moment: number; area: number; count: number; provided: number }

export function designBeam(i: BeamInput) {
  const need = (ok: boolean, message: string) => {
    if (!ok) throw new Error(message);
  };
  need(i.span > 0 && i.span <= 30, 'Enter a span up to 30 m');
  need(i.dead >= 0 && i.live >= 0, 'Loads cannot be blank or negative');
  need(i.b >= 100 && i.h >= 150 && i.b <= 2000 && i.h <= 3000, 'Width must be 100 to 2000 mm and depth 150 to 3000 mm');
  need(i.cover > 0 && i.bar >= 6 && i.link >= 6, 'Enter cover and bar sizes');
  need(i.fc >= 20 && i.fc <= 50 && i.fy >= 250 && i.fy <= 600, 'Use concrete of 20 to 50 MPa and steel of 250 to 600 MPa');
  const { code, b, h, fc, fy } = i;
  const d = h - i.cover - i.link - i.bar / 2;
  need(d > 0.5 * h, 'The cover and bars leave too little depth');

  const rules = CODES[code];
  const dead = i.dead + (24 * b * h) / 1e6; // self-weight added
  const w = Math.max(rules.deadOnly * dead, rules.dead * dead + rules.live * i.live);
  const L = i.span;
  const cases =
    i.support === 'simple' ? [{ where: 'Bottom, mid-span', moment: (w * L * L) / 8 }]
    : i.support === 'cantilever' ? [{ where: 'Top, at support', moment: (w * L * L) / 2 }]
    : [
        { where: 'Top, at supports', moment: (w * L * L) / 12 },
        { where: 'Bottom, mid-span', moment: (w * L * L) / 24 },
      ];
  const V = i.support === 'cantilever' ? w * L : (w * L) / 2;
  const problems: string[] = [];

  // Stress block: stress, depth factor, capacity factor, steel stress, neutral axis limit
  const k2 = Math.max(0.67, 0.97 - 0.0025 * fc);
  const k1 = Math.max(0.67, 0.85 - 0.0015 * fc);
  const block = {
    ACI318: [0.85 * fc, Math.max(0.65, Math.min(0.85, 0.85 - (0.05 * (fc - 28)) / 7)), 0.9, fy, 0.375],
    EC2: [(0.85 * fc) / 1.5, 0.8, 1, fy / 1.15, 0.45],
    BS8110: [0.45 * fc, 0.9, 1, 0.95 * fy, 0.5],
    IS456: [(0.36 / 0.84) * fc, 0.84, 1, 0.87 * fy, fy <= 250 ? 0.53 : fy <= 415 ? 0.48 : 0.46],
    AS3600: [k1 * fc, k2, 0.85, fy, 0.36],
    CSA: [k1 * 0.65 * fc, k2, 1, 0.85 * fy, 700 / (700 + fy)],
  }[code];
  const [stress, lambda, phi, fs, limit] = block;

  const minimum = {
    ACI318: (Math.max(0.25 * Math.sqrt(fc), 1.4) / fy) * b * d,
    EC2: Math.max((0.26 * 0.3 * fc ** (2 / 3)) / fy, 0.0013) * b * d,
    BS8110: 0.0013 * b * h,
    IS456: (0.85 * b * d) / fy,
    AS3600: ((0.2 * (h / d) ** 2 * 0.6 * Math.sqrt(fc)) / fy) * b * d,
    CSA: ((0.2 * Math.sqrt(fc)) / fy) * b * h,
  }[code];

  const barArea = (Math.PI * i.bar ** 2) / 4;
  const steel: Steel[] = cases.map(({ where, moment }) => {
    const root = d * d - (2 * moment * 1e6) / (phi * stress * b);
    const a = d - Math.sqrt(Math.max(0, root));
    if (root < 0 || a / lambda / d > limit) problems.push(`${where}: moment too high for tension steel only. Increase the depth or width.`);
    const area = Math.max((stress * b * a) / fs, minimum);
    const count = Math.max(2, Math.ceil(area / barArea));
    const gap = (b - 2 * i.cover - 2 * i.link - count * i.bar) / (count - 1);
    if (gap < Math.max(25, i.bar)) problems.push(`${where}: ${count} bars do not fit in one layer. Use larger bars or a wider beam.`);
    if (area > 0.04 * b * h) problems.push(`${where}: steel exceeds 4% of the section.`);
    return { where, moment, area, count, provided: count * barArea };
  });

  // Shear links (two legs)
  const N = V * 1000;
  const As = steel[0].provided;
  const fyv = Math.min(fy, code === 'ACI318' ? 420 : code === 'IS456' ? 415 : 500);
  const root_fc = Math.sqrt(fc);
  let perMm = 0; // link area needed per mm of beam
  let smax = 0;
  let vmax = 0; // largest shear the section can take, N

  if (code === 'ACI318') {
    const Vc = 0.17 * root_fc * b * d;
    const Vs = Math.max(0, N / 0.75 - Vc);
    vmax = 0.75 * (Vc + 0.66 * root_fc * b * d);
    perMm = Math.max(Vs / (fyv * d), (Math.max(0.062 * root_fc, 0.35) * b) / fyv);
    smax = Vs > 0.33 * root_fc * b * d ? Math.min(d / 4, 300) : Math.min(d / 2, 600);
  } else if (code === 'EC2') {
    const z = 0.9 * d;
    const max = (cot: number) => (b * z * 0.6 * (1 - fc / 250) * (fc / 1.5)) / (cot + 1 / cot);
    const cot = N <= max(2.5) ? 2.5 : 1;
    vmax = max(1);
    perMm = Math.max(N / (z * (fy / 1.15) * cot), (0.08 * root_fc * b) / fy);
    smax = 0.75 * d;
  } else if (code === 'BS8110') {
    const vc = (0.79 * Math.cbrt(Math.min(3, (100 * As) / (b * d))) * Math.max(1, (400 / d) ** 0.25) * Math.cbrt(Math.min(fc, 40) / 25)) / 1.25;
    vmax = Math.min(0.8 * root_fc, 5) * b * d;
    perMm = (b * Math.max(N / (b * d) - vc, 0.4)) / (0.95 * fyv);
    smax = 0.75 * d;
  } else if (code === 'IS456') {
    const pt = Math.min(3, (100 * As) / (b * d));
    const beta = Math.max(1, (0.8 * fc) / (6.89 * pt));
    const tc = (0.85 * Math.sqrt(0.8 * fc) * (Math.sqrt(1 + 5 * beta) - 1)) / (6 * beta);
    vmax = 0.62 * root_fc * b * d;
    perMm = Math.max((N - tc * b * d) / (0.87 * fyv * d), (0.4 * b) / (0.87 * fyv));
    smax = Math.min(0.75 * d, 300);
  } else if (code === 'AS3600') {
    const dv = Math.max(0.72 * h, 0.9 * d);
    const cot = 1 / Math.tan((36 * Math.PI) / 180);
    vmax = 0.75 * 0.55 * 0.9 * fc * b * dv * (cot / (1 + cot * cot));
    perMm = Math.max((N / 0.75 - 0.15 * root_fc * b * dv) / (fyv * dv * cot), (0.08 * root_fc * b) / fyv);
    smax = Math.min(0.5 * h, 300);
  } else {
    const dv = Math.max(0.72 * h, 0.9 * d);
    const cot = 1 / Math.tan((35 * Math.PI) / 180);
    vmax = 0.25 * 0.65 * fc * b * dv;
    perMm = Math.max((N - 0.65 * 0.18 * root_fc * b * dv) / (0.85 * fyv * dv * cot), (0.06 * root_fc * b) / fyv);
    smax = Math.min(0.7 * dv, 600) * (N > vmax / 2 ? 0.5 : 1);
  }
  if (N > vmax) problems.push('Shear is too high for this section. Increase the depth or width.');
  const legs = (2 * Math.PI * i.link ** 2) / 4;
  const wanted = Math.floor(Math.min(legs / perMm, smax) / 25) * 25;
  if (wanted < 75) problems.push('Links would be closer than 75 mm. Use a larger link bar or section.');
  const spacing = Math.max(75, wanted);

  // Span-to-depth guide for deflection
  const minDepth = (L * 1000) / (i.support === 'simple' ? 16 : i.support === 'fixed' ? 21 : 8);

  // Quantities for one beam
  const longKg = (area: number, length: number) => area * length * 7850e-9;
  const linkCount = Math.floor((L * 1000) / spacing) + 1;
  const linkLength = 2 * (b - 2 * i.cover) + 2 * (h - 2 * i.cover) + 20 * i.link;
  const steelKg =
    steel.reduce((sum, s) => sum + longKg(s.provided, L * (s.where.startsWith('Top') && i.support === 'fixed' ? 600 : 1000)), 0) +
    longKg(2 * barArea, L * 1000) +
    longKg((Math.PI * i.link ** 2) / 4, linkCount * linkLength);

  return { w, V, d, steel, spacing, linkCount, steelKg, concrete: (b * h * L) / 1e6, minDepth, problems };
}

// Shallowest depth, in 50 mm steps, that passes every check
export function suggestDepth(input: BeamInput) {
  for (let h = 200; h <= 1500; h += 50) {
    try {
      const r = designBeam({ ...input, h });
      if (!r.problems.length && h >= r.minDepth) return h;
    } catch {
      // too shallow to calculate
    }
  }
  return null;
}