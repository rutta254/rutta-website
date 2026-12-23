import { NextResponse } from 'next/server';

// Slab checks. Units: m, mm, MPa, kN. Simplified methods: see "notes" in the reply.
type Code = 'ACI318' | 'EC2' | 'BS8110';

function positive(value: unknown, name: string): number {
  const n = Number(value);
  if (!(n > 0)) throw new Error(`Enter a ${name} greater than 0`);
  return n;
}

// Bending capacity per metre width (kNm)
function moment(code: Code, As: number, fc: number, fy: number, d: number) {
  const fs = code === 'ACI318' ? fy : code === 'EC2' ? fy / 1.15 : 0.95 * fy;
  const stress = code === 'ACI318' ? 0.85 * fc : code === 'EC2' ? (0.85 * fc) / 1.5 : 0.45 * fc;
  const a = (As * fs) / (stress * 1000); // stress block depth
  const M = (As * fs * (d - a / 2)) / 1e6;
  return code === 'ACI318' ? 0.9 * M : M;
}

// Concrete shear stress without links (MPa)
function shearStress(code: Code, As: number, fc: number, d: number) {
  if (code === 'ACI318') return 0.75 * 0.17 * Math.sqrt(fc);
  if (code === 'EC2') {
    const k = Math.min(2, 1 + Math.sqrt(200 / d));
    const rho = Math.min(0.02, As / (1000 * d));
    return Math.max(0.12 * k * Math.cbrt(100 * rho * fc), 0.035 * k ** 1.5 * Math.sqrt(fc));
  }
  const percent = Math.min(3, (100 * As) / (1000 * d));
  const depthFactor = Math.max(0.67, (400 / d) ** 0.25);
  const strength = Math.cbrt(Math.min(fc, 40) / 25);
  return (0.79 * Math.cbrt(percent) * depthFactor * strength) / 1.25;
}

function analyse(body: any) {
  const code: Code = ['ACI318', 'EC2', 'BS8110'].includes(body.design_code) ? body.design_code : 'ACI318';
  const system: string = body.slab_system;
  const flat = system === 'flat_plate' || system === 'flat_slab';
  const support: string = flat ? 'continuous' : body.support_condition;

  const lx = positive(body.lx, 'short span');
  const ly = positive(body.ly, 'long span');
  if (ly < lx) throw new Error('The long span Ly must not be shorter than Lx');
  const h = positive(body.thickness, 'slab thickness');
  const cover = positive(body.cover, 'cover');
  const fc = positive(body.fc, 'concrete strength');
  const fy = positive(body.fy, 'steel strength');
  const gk = Number(body.dead_load);
  const qk = Number(body.live_load);
  if (!(gk >= 0) || !(qk >= 0)) throw new Error('Loads cannot be blank or negative');
  const phiX = positive(body.bar_diam, 'X bar diameter');
  const phiY = positive(body.bar_diam_y, 'Y bar diameter');
  const AsX = (Math.PI * phiX ** 2 * 250) / positive(body.bar_spacing, 'X bar spacing');
  const AsY = (Math.PI * phiY ** 2 * 250) / positive(body.bar_spacing_y, 'Y bar spacing');

  const dx = h - cover - phiX / 2;
  const dy = dx - (phiX + phiY) / 2; // inner layer
  if (!(dy > 0)) throw new Error('The slab is too thin for this cover and these bars');

  const dead = gk + (24 * h) / 1000;
  const wu =
    code === 'ACI318' ? Math.max(1.4 * dead, 1.2 * dead + 1.6 * qk)
    : code === 'EC2' ? 1.35 * dead + 1.5 * qk
    : 1.4 * dead + 1.6 * qk;

  const cantilever = support === 'cantilever';
  const oneWay = !flat && (system === 'one_way_solid' || ly / lx > 2 || cantilever);
  const coefficient = cantilever ? 0.5 : support === 'continuous' ? 1 / 12 : 0.125;

  let Mx: number;
  let My: number;
  let V: number;
  let c1 = 0;
  let c2 = 0;

  if (flat) {
    c1 = positive(body.col_w, 'column width');
    c2 = positive(body.col_h, 'column depth');
    const lnx = lx - c1 / 1000;
    const lny = ly - c2 / 1000;
    if (!(lnx > 0) || !(lny > 0)) throw new Error('The columns are larger than the span');
    // Direct design, interior panel: peak column strip moment over the support
    const strip = 0.5 * lx;
    Mx = (0.65 * 0.75 * ((wu * ly * lnx ** 2) / 8)) / strip;
    My = (0.65 * 0.75 * ((wu * lx * lny ** 2) / 8)) / strip;
    V = (wu * lny) / 2;
  } else if (oneWay) {
    Mx = coefficient * wu * lx ** 2;
    My = 0.2 * Mx;
    V = wu * lx * (cantilever ? 1 : support === 'continuous' ? 0.6 : 0.5);
  } else {
    const wx = (wu * ly ** 4) / (lx ** 4 + ly ** 4);
    Mx = coefficient * wx * lx ** 2;
    My = coefficient * (wu - wx) * ly ** 2;
    V = (wu * lx) / 2;
  }

  const check = (name: string, demand: number, capacity: number, unit: string) => ({
    name,
    unit,
    demand: Number(demand.toFixed(2)),
    capacity: Number(capacity.toFixed(2)),
    ratio: Number((demand / capacity).toFixed(2)),
    pass: demand <= capacity,
  });

  const checks = [
    check('Bending, X bars', Mx, moment(code, AsX, fc, fy, dx), 'kNm/m'),
    check('Bending, Y bars', My, moment(code, AsY, fc, fy, dy), 'kNm/m'),
    check('One-way shear', V, shearStress(code, AsX, fc, dx) * dx, 'kN/m'),
  ];

  if (flat) {
    const drop = system === 'flat_slab' ? positive(body.drop_panel_t, 'drop panel thickness') : 0;
    const d = (dx + dy) / 2 + drop;
    const As = (AsX + AsY) / 2;
    let perimeter: number;
    let inside: number; // loaded area inside the perimeter, m2
    let stress: number;
    let factor = 1;

    if (code === 'ACI318') {
      perimeter = 2 * (c1 + c2 + 2 * d);
      inside = ((c1 + d) * (c2 + d)) / 1e6;
      const beta = Math.max(c1, c2) / Math.min(c1, c2);
      stress = 0.75 * Math.sqrt(fc) * Math.min(0.33, 0.17 * (1 + 2 / beta), 0.083 * ((40 * d) / perimeter + 2));
    } else if (code === 'EC2') {
      perimeter = 2 * (c1 + c2) + 4 * Math.PI * d;
      inside = (c1 * c2 + 4 * d * (c1 + c2) + 4 * Math.PI * d * d) / 1e6;
      stress = shearStress(code, As, fc, d);
      factor = 1.15; // interior column
    } else {
      perimeter = 2 * (c1 + c2) + 12 * d;
      inside = ((c1 + 3 * d) * (c2 + 3 * d)) / 1e6;
      stress = shearStress(code, As, fc, d);
      factor = 1.15;
    }

    const Vp = factor * wu * Math.max(0, lx * ly - inside);
    checks.push(check('Punching shear', Vp, (stress * perimeter * d) / 1000, 'kN'));
  }

  const fctm = 0.3 * fc ** (2 / 3);
  const AsMin =
    code === 'ACI318' ? 0.0018 * 1000 * h
    : code === 'EC2' ? Math.max((0.26 * fctm * 1000 * dx) / fy, 0.0013 * 1000 * dx)
    : 0.0013 * 1000 * h;
  checks.push(check('Minimum steel', AsMin, Math.min(AsX, AsY), 'mm²/m'));

  const span = flat ? ly : lx;
  const limit = cantilever ? 7 : flat ? 24 : support === 'continuous' ? 26 : 20;
  checks.push(check('Span / depth (deflection guide)', (span * 1000) / (flat ? dy : dx), limit, ''));

  const notes = ['Deflection is a span/depth guide only. Crack widths are not checked.'];
  if (flat) notes.push('Flat slab moments assume a regular interior panel. Edge and corner columns are not checked.');
  if (system === 'flat_slab') notes.push('Punching outside the drop panel is not checked.');

  return {
    system: flat ? (system === 'flat_slab' ? 'Flat slab with drop panels' : 'Flat plate') : oneWay ? 'One-way slab' : 'Two-way slab',
    wu: Number(wu.toFixed(2)),
    checks,
    pass: checks.every((c) => c.pass),
    notes,
  };
}

export async function POST(req: Request) {
  try {
    return NextResponse.json({ success: true, data: analyse(await req.json()) });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Slab analysis failed';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}