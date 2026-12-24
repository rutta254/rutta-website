// Foundation checks and reinforcement. Rigid footing, linear soil pressure.
// Units: plan sizes and depths in mm unless named _m, loads kN and kNm, stresses MPa, soil kPa.

export type Code = 'ACI318' | 'EC2';
export type Kind = 'pad' | 'strip' | 'combined' | 'trapezoidal' | 'strap';

export interface FoundationInput {
  code: Code; kind: Kind;
  L: number; B: number; B2: number; L2: number; H: number; cover: number; bar: number;
  cL: number; cB: number; edge: number; spacing: number; strapB: number; strapH: number;
  qa: number; gamma: number; depth: number; fc: number; fy: number;
  Pd: number; Pl: number; MLd: number; MLl: number; MBd: number; MBl: number; P2d: number; P2l: number;
}

export interface Bar { place: string; size: number; spacing: number | null; count: number; length: number; kg: number }

export function designFoundation(i: FoundationInput) {
  const need = (ok: boolean, message: string) => {
    if (!ok) throw new Error(message);
  };
  const { kind } = i;
  const two = kind === 'combined' || kind === 'trapezoidal' || kind === 'strap';
  const ec = i.code === 'EC2';
  need(i.B > 0 && i.H > 0 && i.cover > 0 && i.bar > 0, 'Enter the footing width, thickness, cover and bar size');
  need(kind === 'strip' || i.L > 0, 'Enter the footing length');
  need(i.cB > 0 && (kind === 'strip' || i.cL > 0), 'Enter the column or wall size');
  need(i.qa > 0 && i.gamma >= 0 && i.fc > 0 && i.fc <= 50 && i.fy > 0, 'Check the soil and material values (concrete up to 50 MPa)');
  need(i.depth >= i.H, 'Founding depth cannot be less than the footing thickness');
  need([i.Pd, i.Pl, i.MLd, i.MLl, i.MBd, i.MBl].every(Number.isFinite) && i.Pd > 0 && i.Pl >= 0, 'Enter the column loads');

  const dL = i.H - i.cover - i.bar / 2;
  const dB = dL - i.bar;
  need(dB > 100, 'The footing is too thin for this cover and bar size');

  const factor = (dead: number, live: number) =>
    ec ? 1.35 * dead + 1.5 * live : Math.max(1.4 * dead, 1.2 * dead + 1.6 * live);
  const overburden = (24 * i.H + i.gamma * (i.depth - i.H)) / 1000; // kPa from footing and soil on it
  const fcd = ec ? (0.85 * i.fc) / 1.5 : 0.85 * i.fc;
  const fs = ec ? i.fy / 1.15 : i.fy;
  const barArea = (Math.PI * i.bar ** 2) / 4;

  const checks: { name: string; demand: number; limit: number; unit: string; pass: boolean }[] = [];
  const check = (name: string, demand: number, limit: number, unit: string) =>
    checks.push({ name, unit, demand: Number(demand.toFixed(2)), limit: Number(limit.toFixed(2)), pass: demand <= limit });
  const schedule: Bar[] = [];
  let links: number | null = null; // strap beam shear links, mm2 per metre

  // Steel area per metre width (mm2) for a moment in kNm per metre
  const steelFor = (M: number, d: number) => {
    const root = d * d - (2 * M * 1e6) / ((ec ? 1 : 0.9) * fcd * 1000);
    if (root <= 0) return Infinity;
    return ((d - Math.sqrt(root)) * fcd * 1000) / fs;
  };
  const minSteel = (d: number) =>
    ec ? Math.max((0.26 * 0.3 * i.fc ** (2 / 3)) / i.fy, 0.0013) * 1000 * d : 0.0018 * 1000 * i.H;
  // Concrete shear stress (MPa)
  const shearStress = (As: number, d: number) => {
    if (!ec) return 0.75 * 0.17 * Math.sqrt(i.fc);
    const k = Math.min(2, 1 + Math.sqrt(200 / d));
    return Math.max(0.12 * k * Math.cbrt(100 * Math.min(0.02, As / (1000 * d)) * i.fc), 0.035 * k ** 1.5 * Math.sqrt(i.fc));
  };

  // Designs one layer of bars and adds it to the schedule. Returns the area provided per metre.
  const layer = (place: string, M: number, d: number, runMm: number, acrossMm: number) => {
    let As = steelFor(M, d);
    if (!Number.isFinite(As)) {
      check(`${place}: section deep enough`, M, 0, 'kNm/m');
      As = minSteel(d);
    }
    As = Math.max(As, minSteel(d));
    const wanted = Math.floor((barArea * 1000) / As / 25) * 25;
    if (wanted < 75) check(`${place}: bar spacing (use larger bars)`, 75, wanted, 'mm');
    const spacing = Math.max(75, Math.min(250, wanted));
    const count = Math.ceil((acrossMm - 2 * i.cover) / spacing) + 1;
    const length = runMm - 2 * i.cover + 24 * i.bar; // with a 12-bar-diameter bend each end
    schedule.push({ place, size: i.bar, spacing, count, length, kg: (count * length * barArea * 7850) / 1e9 });
    return (barArea * 1000) / spacing;
  };

  const oneWay = (name: string, q: number, arm: number, d: number, As: number) =>
    check(name, (q * Math.max(0, arm - d)) / 1000, shearStress(As, d) * d, 'kN/m');

  // Punching around a column. edgeMm: column centre to the near footing edge, along the length.
  const punching = (name: string, P: number, q: number, As: number, edgeMm: number, limitArm: number, beta = 1) => {
    const d = (dL + dB) / 2;
    const at = (r: number, round: boolean) => {
      const isEdge = edgeMm - i.cL / 2 < r;
      const corner = round ? Math.PI * r : 4 * r;
      const u = isEdge ? i.cB + 2 * (i.cL / 2 + edgeMm) + corner : 2 * (i.cL + i.cB) + 2 * corner;
      const area = isEdge
        ? (edgeMm + i.cL / 2 + r) * (i.cB + 2 * r)
        : i.cL * i.cB + 2 * r * (i.cL + i.cB) + (round ? Math.PI : 4) * r * r;
      return { u, V: Math.max(0, P - (q * area) / 1e6), isEdge };
    };
    if (!ec) {
      const { u, V, isEdge } = at(d / 2, false);
      const ratio = Math.max(i.cL, i.cB) / Math.min(i.cL, i.cB);
      const v = 0.75 * Math.sqrt(i.fc) * Math.min(0.33, 0.17 * (1 + 2 / ratio), 0.083 * (((isEdge ? 30 : 40) * d) / u + 2));
      check(name, beta * V * (isEdge ? 1.2 : 1), (v * u * d) / 1000, 'kN');
      return;
    }
    let worst = { demand: 0, limit: 1 };
    for (let step = 1; step <= 8; step++) {
      const r = (step / 4) * d;
      if (step > 2 && r > limitArm) break;
      const { u, V, isEdge } = at(r, true);
      const demand = V * Math.max(beta, isEdge ? 1.4 : 1);
      const limit = (shearStress(As, d) * ((2 * d) / r) * u * d) / 1000;
      if (demand / limit > worst.demand / worst.limit) worst = { demand, limit };
    }
    check(name, worst.demand, worst.limit, 'kN');
    check(`${name}, at the column face`, beta * P, (0.4 * 0.6 * (1 - i.fc / 250) * fcd * 2 * (i.cL + i.cB) * d) / 1000, 'kN');
  };

  const Ps = i.Pd + i.Pl;
  const Pu = factor(i.Pd, i.Pl);
  const P2s = two ? i.P2d + i.P2l : 0;
  const P2u = two ? factor(i.P2d, i.P2l) : 0;
  if (two) need(i.P2d > 0 && i.P2l >= 0 && i.spacing > 0 && i.edge >= i.cL / 2, 'Check column 2 loads, spacing and edge distance');

  if (kind === 'pad' || kind === 'strip') {
    const strip = kind === 'strip';
    const L = strip ? 1 : i.L / 1000;
    const B = i.B / 1000;
    need(i.B > i.cB && (strip || i.L > i.cL), 'The footing must be bigger than the column or wall');
    const P = Ps + overburden * L * B;
    const eL = strip ? 0 : Math.abs(i.MLd + i.MLl) / P;
    const eB = Math.abs(i.MBd + i.MBl) / P;
    const kern = (6 * eL) / L + (6 * eB) / B;
    check('Load within the middle third (no uplift)', kern, 1, '');
    check('Soil bearing pressure', (P / (L * B)) * (1 + kern), i.qa, 'kPa');

    const euL = strip ? 0 : Math.abs(factor(i.MLd, i.MLl)) / Pu;
    const euB = Math.abs(factor(i.MBd, i.MBl)) / Pu;
    const qAvg = Pu / (L * B);
    const qMax = qAvg * (1 + (6 * euL) / L + (6 * euB) / B);
    const armB = (i.B - i.cB) / 2;
    const asB = layer(strip ? 'Bottom bars across the width' : 'Bottom bars along B', (qMax * (armB / 1000) ** 2) / 2, strip ? dL : dB, i.B, strip ? 1000 : i.L);
    oneWay('One-way shear, width direction', qMax, armB, strip ? dL : dB, asB);
    if (strip) layer('Distribution bars along the wall', 0, dB, 1000, i.B);
    else {
      const armL = (i.L - i.cL) / 2;
      const asL = layer('Bottom bars along L', (qMax * (armL / 1000) ** 2) / 2, dL, i.L, i.B);
      oneWay('One-way shear, length direction', qMax, armL, dL, asL);
      // EC2 eq. 6.43 allowance for moment
      const beta = 1 + 1.8 * Math.hypot(euL / ((i.cL + 4 * dL) / 1000), euB / ((i.cB + 4 * dB) / 1000));
      punching('Punching shear', Pu, qAvg, Math.sqrt(asL * asB), i.L / 2, Math.min(armL, armB), beta);
    }
  } else if (kind === 'strap') {
    const L1 = i.L / 1000;
    const L2 = i.L2 / 1000;
    const B1 = i.B / 1000;
    const B2 = i.B2 / 1000;
    const x1 = i.edge / 1000;
    const S = i.spacing / 1000;
    const e = L1 / 2 - x1;
    need(L2 > 0 && B2 > 0 && i.strapB > 0 && i.strapH > 0, 'Enter both pads and the strap beam');
    need(e >= 0 && x1 < L1, 'Column 1 must sit between the outer edge and the middle of pad 1');
    need(x1 + S - L2 / 2 > L1, 'The two pads overlap. Use a combined footing');
    const strapWeight = (24 * (i.strapB * i.strapH) * (x1 + S - L2 / 2 - L1)) / 1e6;
    const R1 = (Ps * S) / (S - e);
    const R2 = Ps + P2s - R1;
    const R1u = (Pu * S) / (S - e);
    const R2u = Pu + P2u - R1u;
    need(R2 > 0 && R2u > 0, 'Column 1 would lift column 2. Increase the spacing or column 2 load');
    check('Soil pressure, pad 1', (R1 + strapWeight / 2) / (L1 * B1) + overburden, i.qa, 'kPa');
    check('Soil pressure, pad 2', (R2 + strapWeight / 2) / (L2 * B2) + overburden, i.qa, 'kPa');

    ([
      ['Pad 1', L1, B1, R1u],
      ['Pad 2', L2, B2, R2u],
    ] as const).forEach(([name, L, B, R]) => {
      const q = R / (L * B);
      const arm = (B * 1000 - i.strapB) / 2;
      need(arm > 0, `${name} must be wider than the strap`);
      const as = layer(`${name}: bottom bars across`, (q * (arm / 1000) ** 2) / 2, dL, B * 1000, L * 1000);
      oneWay(`${name}: one-way shear`, q, arm, dL, as);
      const armL = name === 'Pad 2' ? (L * 1000 - i.cL) / 2 : 0;
      const asL = layer(`${name}: bottom bars along`, (q * (armL / 1000) ** 2) / 2, dB, L * 1000, B * 1000);
      if (name === 'Pad 2') punching('Pad 2: punching shear', P2u, q, Math.sqrt(as * asL), (L * 1000) / 2, Math.min(arm, armL));
    });

    // Strap beam: largest moment is where the shear is zero, inside pad 1
    const w = R1u / L1;
    const x0 = Pu / w;
    const M = Math.abs((w * x0 * x0) / 2 - Pu * (x0 - x1));
    const V = R1u - Pu;
    const bw = i.strapB;
    const d = i.strapH - i.cover - 10 - i.bar / 2;
    const perMetre = steelFor(M / (bw / 1000), d);
    const As = Number.isFinite(perMetre) ? Math.max((perMetre * bw) / 1000, (minSteel(d) * bw) / 1000) : Infinity;
    if (!Number.isFinite(As)) check('Strap beam deep enough in bending', M, 0, 'kNm');
    const count = Number.isFinite(As) ? Math.max(2, Math.ceil(As / barArea)) : 2;
    const length = (x1 + S) * 1000 + 24 * i.bar;
    ['Strap top bars', 'Strap bottom bars'].forEach((place, n) => {
      const bars = n === 0 ? count : Math.max(2, Math.ceil((count * barArea) / 2 / barArea));
      schedule.push({ place, size: i.bar, spacing: null, count: bars, length, kg: (bars * length * barArea * 7850) / 1e9 });
    });
    const maxShear = ec ? (0.5 * bw * 0.9 * d * 0.6 * (1 - i.fc / 250) * fcd) / 1000 : (0.75 * 0.83 * Math.sqrt(i.fc) * bw * d) / 1000;
    check('Strap beam: maximum shear', V, maxShear, 'kN');
    const Vc = (shearStress((As * 1000) / bw, d) * bw * d) / 1000;
    links = V <= (ec ? Vc : Vc / 2) ? 0 : ec ? (V * 1000) / (0.9 * d * fs) : Math.max((V / 0.75 - Vc / 0.75) * 1000 / (i.fy * d), (0.35 * bw) / i.fy);
    links = Math.ceil(links * 1000);
  } else {
    const L = i.L / 1000;
    const B1 = i.B / 1000;
    const B2 = kind === 'trapezoidal' ? i.B2 / 1000 : B1;
    const x1 = i.edge / 1000;
    const x2 = x1 + i.spacing / 1000;
    need(B2 > 0 && i.B > i.cB && B2 * 1000 > i.cB, 'The footing must be wider than the columns');
    need(x2 + i.cL / 2000 <= L, 'Column 2 falls outside the footing. Increase the length');
    const A = ((B1 + B2) / 2) * L;
    const centre = (L * (B1 + 2 * B2)) / (3 * (B1 + B2));
    const I = (L ** 3 * (B1 * B1 + 4 * B1 * B2 + B2 * B2)) / (36 * (B1 + B2));
    const width = (x: number) => B1 + ((B2 - B1) * x) / L;
    const pressure = (P: number, xr: number) => (x: number) => P / A + (P * (xr - centre) * (x - centre)) / I;

    // Service pressure. Footing and soil weight act through the centroid
    const total = Ps + P2s + overburden * A;
    const q = pressure(total, (Ps * x1 + P2s * x2 + overburden * A * centre) / total);
    check('No uplift at either end', Math.max(0, -Math.min(q(0), q(L))), 0, 'kPa');
    check('Soil bearing pressure', Math.max(q(0), q(L)), i.qa, 'kPa');

    // Strength: integrate the net factored pressure along the length
    const qu = pressure(Pu + P2u, (Pu * x1 + P2u * x2) / (Pu + P2u));
    const n = 2000;
    const step = L / n;
    let V = 0;
    let M = 0;
    let bottom = 0;
    let top = 0;
    let shear = 0;
    const d = dL;
    for (let j = 0; j < n; j++) {
      const x = (j + 0.5) * step;
      let next = V + qu(x) * width(x) * step;
      if (x - step / 2 <= x1 && x1 < x + step / 2) next -= Pu;
      if (x - step / 2 <= x2 && x2 < x + step / 2) next -= P2u;
      M += ((V + next) / 2) * step;
      V = next;
      bottom = Math.max(bottom, M / width(x));
      top = Math.max(top, -M / width(x));
      const clear = [x1, x2].every((c) => Math.abs(x - c) >= (i.cL / 2 + d) / 1000);
      if (clear) shear = Math.max(shear, Math.abs(V) / width(x));
    }
    const wide = Math.max(i.B, B2 * 1000);
    const asBottom = layer('Bottom bars along the length', bottom, dL, i.L, wide);
    const asTop = layer('Top bars along the length', top, dL, i.L, wide);
    check('One-way shear along the length', shear, shearStress(Math.min(asBottom, asTop), d) * d, 'kN/m');

    let across = 0;
    const columns = [['1', x1, Pu], ['2', x2, P2u]] as const;
    columns.forEach(([, x, P]) => {
      const b = width(x);
      const arm = (b * 1000 - i.cB) / 2000;
      const band = Math.min(i.cL + 2 * dB, 2 * (x * 1000), 2 * (L - x) * 1000) / 1000;
      across = Math.max(across, (P / (b * Math.max(band, i.cL / 1000))) * (arm * arm) / 2, (qu(x) * arm * arm) / 2);
    });
    const asAcross = layer('Bottom bars across the width', across, dB, wide, i.L);
    columns.forEach(([name, x, P]) => {
      const nearEdge = Math.min(x, L - x) * 1000;
      punching(`Punching shear, column ${name}`, P, qu(x), Math.sqrt(asAcross * asTop), nearEdge, (width(x) * 1000 - i.cB) / 2);
    });
  }

  return {
    checks,
    links,
    schedule,
    steelKg: schedule.reduce((s, b) => s + b.kg, 0),
    pass: checks.every((c) => c.pass),
  };
}