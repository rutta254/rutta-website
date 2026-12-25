// Wall checks: strain compatibility for bending with axial load. Units: mm, MPa, kN, kNm.
import { analyzeBeam, type SupportType } from './beam';

export type Code = 'ACI318' | 'EC2' | 'BS8110';
export type WallType = 'basement' | 'retaining' | 'shear';
export type Support = 'pinned_pinned' | 'fixed_free' | 'fixed_fixed' | 'fixed_pinned';

export interface WallInput {
  code: Code; type: WallType; support: Support;
  length: number; height: number; thickness: number; cover: number;
  phi: number; gamma: number; surcharge: number;
  vDiam: number; vSpacing: number; hDiam: number; hSpacing: number; layers: number;
  fc: number; fy: number;
  Pu: number; Mu: number; Vu: number;
}

const BEAM_SUPPORT: Record<Support, SupportType> = {
  pinned_pinned: 'simply_supported',
  fixed_free: 'cantilever',
  fixed_fixed: 'fixed_fixed',
  fixed_pinned: 'propped_cantilever',
};
const K_FACTOR: Record<Support, number> = { pinned_pinned: 1, fixed_free: 2, fixed_fixed: 0.75, fixed_pinned: 0.85 };

type Layer = { pos: number; area: number };

// Moment capacity of a b x D section at axial load N (kN), and the squash load limit
function capacity(i: WallInput, b: number, D: number, layers: Layer[], N: number) {
  const aci = i.code === 'ACI318';
  const ec = i.code === 'EC2';
  const ecu = aci ? 0.003 : 0.0035;
  const block = aci ? Math.max(0.65, Math.min(0.85, 0.85 - (0.05 * (i.fc - 28)) / 7)) : ec ? 0.8 : 0.9;
  const fcd = aci ? 0.85 * i.fc : ec ? (0.85 * i.fc) / 1.5 : 0.45 * i.fc;
  const fyd = aci ? i.fy : ec ? i.fy / 1.15 : 0.95 * i.fy;
  const As = layers.reduce((s, l) => s + l.area, 0);
  const Pmax = aci
    ? (0.8 * 0.65 * (0.85 * i.fc * (b * D - As) + i.fy * As)) / 1000
    : ec
    ? (fcd * (b * D - As) + Math.min(fyd, 400) * As) / 1000
    : (0.35 * i.fc * (b * D - As) + 0.67 * i.fy * As) / 1000;

  const points = [{ P: (-(aci ? 0.9 : 1) * fyd * As) / 1000, M: 0 }];
  for (let j = 1; j <= 180; j++) {
    const c = D * 0.01 * 1.037 ** j; // neutral axis depth
    const a = Math.min(D, block * c);
    let P = fcd * a * b;
    let M = P * (D / 2 - a / 2);
    let tension = 0;
    for (const l of layers) {
      const strain = (ecu * (c - l.pos)) / c;
      const force = (Math.max(-fyd, Math.min(fyd, 200000 * strain)) - (l.pos <= a ? fcd : 0)) * l.area;
      P += force;
      M += force * (D / 2 - l.pos);
      tension = Math.max(tension, -strain);
    }
    const phi = aci ? Math.max(0.65, Math.min(0.9, 0.65 + (0.25 * (tension - fyd / 200000)) / 0.003)) : 1;
    points.push({ P: (phi * P) / 1000, M: (phi * M) / 1e6 });
  }
  points.push({ P: Pmax, M: 0 });

  let M = Infinity;
  for (let j = 1; j < points.length; j++) {
    const p = { ...points[j - 1], P: Math.min(points[j - 1].P, Pmax) };
    const q = { ...points[j], P: Math.min(points[j].P, Pmax) };
    if (p.P !== q.P && N >= Math.min(p.P, q.P) && N <= Math.max(p.P, q.P)) {
      M = Math.min(M, p.M + ((N - p.P) / (q.P - p.P)) * (q.M - p.M));
    }
  }
  return { Pmax, M: Number.isFinite(M) ? Math.max(0, M) : 0, As, fcd, fyd };
}

export function analyseWall(i: WallInput) {
  const need = (ok: boolean, message: string) => {
    if (!ok) throw new Error(message);
  };
  const shearWall = i.type === 'shear';
  need(i.length > 0 && i.height > 0 && i.thickness > 0, 'Enter the wall sizes');
  need(i.cover > 0 && i.vDiam > 0 && i.hDiam > 0 && i.vSpacing >= 50 && i.hSpacing >= 50, 'Enter cover, bar sizes and spacings (50 mm or more)');
  need(i.fc > 0 && i.fc <= 50, 'Concrete strength must be above 0 and no more than 50 MPa');
  need(i.fy > 0, 'Enter the steel strength');
  need(i.Pu >= 0, 'Axial load must be 0 or more');
  if (shearWall) need(Number.isFinite(i.Mu) && Number.isFinite(i.Vu), 'Enter the moment and shear (use 0 if none)');
  else need(i.phi >= 15 && i.phi <= 45 && i.gamma > 0 && i.surcharge >= 0, 'Check the soil values (friction angle 15 to 45)');

  const t = i.thickness;
  const L = i.length;
  const H = i.height / 1000;
  const inner = i.cover + i.hDiam + i.vDiam / 2;
  need(t > 2 * inner, 'The wall is too thin for this cover and these bars');

  const vBar = (Math.PI * i.vDiam ** 2) / 4;
  const hBar = (Math.PI * i.hDiam ** 2) / 4;
  const perMetre = (vBar * 1000) / i.vSpacing;
  const faces = i.layers === 2 ? [inner, t - inner] : [t / 2];
  const stripLayers = faces.map((pos) => ({ pos, area: perMetre }));
  const stripN = i.Pu / (L / 1000); // axial load per metre of wall

  // Slenderness: additional moment from deflection under axial load
  const le = K_FACTOR[i.support] * i.height;
  const eMin = Math.max(20, t / 30);
  const eAdd = le / t > 10 ? (t * (le / t) ** 2) / 2000 : 0;

  // Earth pressure on a 1 m strip, analysed as a beam from the base up
  let soil: { M: number; V: number; K: number; x: number[]; moment: number[]; shear: number[] } | null = null;
  if (!shearWall) {
    const rad = (i.phi * Math.PI) / 180;
    const K = i.type === 'basement' ? 1 - Math.sin(rad) : Math.tan(Math.PI / 4 - rad / 2) ** 2;
    const [soilFactor, liveFactor] = i.code === 'ACI318' ? [1.6, 1.6] : i.code === 'EC2' ? [1.35, 1.5] : [1.4, 1.6];
    const base = soilFactor * K * i.gamma * H;
    const beam = analyzeBeam({
      element_type: 'beam',
      span: H,
      support: BEAM_SUPPORT[i.support],
      loads: [
        { type: 'udl', intensity: base + liveFactor * K * i.surcharge, start: 0, end: H },
        { type: 'triangular', intensity: -base, start: 0, end: H },
      ],
    });
    soil = {
      K,
      M: beam.critical_values.max_bending_moment,
      V: beam.critical_values.max_shear_force,
      x: beam.x_coords,
      moment: beam.bending_moment,
      shear: beam.shear_force,
    };
  }

  const strip = capacity(i, 1000, t, stripLayers, stripN);
  const stripMoment = (soil ? soil.M : 0) + (stripN * (eMin + eAdd)) / 1000;

  // Shear stress carried by concrete
  const shearD = shearWall ? 0.8 * L : t - (i.layers === 2 ? inner : t / 2);
  const shearB = shearWall ? t : 1000;
  const vSteelArea = shearWall ? perMetre * i.layers * (L / 1000) : perMetre;
  const rho = Math.min(0.02, vSteelArea / 2 / (shearB * shearD));
  const k = Math.min(2, 1 + Math.sqrt(200 / shearD)); // EC2 size factor
  const vc =
    i.code === 'ACI318'
      ? 0.75 * 0.17 * Math.sqrt(i.fc)
      : i.code === 'EC2'
      ? Math.max(0.12 * k * Math.cbrt(100 * rho * i.fc), 0.035 * k ** 1.5 * Math.sqrt(i.fc))
      : (0.79 * Math.cbrt(100 * rho) * Math.max(0.67, (400 / shearD) ** 0.25) * Math.cbrt(Math.min(i.fc, 40) / 25)) / 1.25;
  let Vr = (vc * shearB * shearD) / 1000;
  if (shearWall) {
    const perMm = (i.layers * hBar) / i.hSpacing;
    const Vs = (perMm * shearD * strip.fyd) / 1000;
    Vr = i.code === 'ACI318' ? Vr + 0.75 * Vs : i.code === 'EC2' ? Math.max(Vr, 0.9 * Vs) : Vr + Vs;
  }

  // Upper limit set by concrete crushing: more steel cannot raise shear capacity past this
  const vMax =
    i.code === 'ACI318'
      ? 0.75 * 0.66 * Math.sqrt(i.fc)
      : i.code === 'EC2'
      ? (0.9 * 0.5 * 0.6 * (1 - i.fc / 250) * i.fc) / 1.5
      : Math.min(0.8 * Math.sqrt(i.fc), 5);
  Vr = Math.min(Vr, (vMax * shearB * shearD) / 1000);

  const rhoV = (100 * perMetre * i.layers) / (1000 * t);
  const rhoH = (100 * ((hBar * 1000) / i.hSpacing) * i.layers) / (1000 * t);
  const minV = i.code === 'ACI318' ? 0.12 : i.code === 'EC2' ? 0.2 : 0.4;
  const minH = i.code === 'ACI318' ? 0.2 : i.code === 'EC2' ? Math.max(0.1, 0.25 * rhoV) : 0.25;

  const check = (name: string, demand: number, limit: number, unit: string, pass = demand <= limit) => ({
    name, unit, pass, demand: Number(demand.toFixed(2)), limit: Number(limit.toFixed(2)),
  });
  const checks = [
    check('Axial load per metre', stripN, strip.Pmax, 'kN/m'),
    check('Bending through the thickness', stripMoment, strip.M, 'kNm/m'),
  ];
  if (shearWall) {
    const count = Math.floor((L - 2 * i.cover) / i.vSpacing) + 1;
    const step = (L - 2 * i.cover) / Math.max(1, count - 1);
    const along = Array.from({ length: count }, (_, j) => ({ pos: i.cover + j * step, area: vBar * i.layers }));
    const inPlane = capacity(i, t, L, along, i.Pu);
    checks.push(check('Bending along the length', Math.abs(i.Mu), inPlane.M, 'kNm'));
    checks.push(check('Shear along the length', Math.abs(i.Vu), Vr, 'kN'));
  } else {
    checks.push(check('Shear through the thickness', soil!.V, Vr, 'kN/m'));
  }
  checks.push(
    check('Slenderness (effective height / thickness)', le / t, 30, ''),
    check('Minimum vertical steel', minV, rhoV, '%'),
    check('Minimum horizontal steel', minH, rhoH, '%')
  );

  const notes = [
    'Slender effects use a simplified additional moment. Crack widths and deflection are not checked.',
    shearWall
      ? 'Vertical bars are assumed evenly spread. Boundary elements are not checked.'
      : 'Water pressure is not included. Overturning, sliding and ground bearing are not checked.',
  ];

  return { checks, pass: checks.every((c) => c.pass), soil, notes };
}