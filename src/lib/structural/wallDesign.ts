// Reinforced concrete wall design (shear, basement, retaining).
// Units: mm for sizes/spacings, m for length/height, kN, kNm, MPa.

import { analyseWall, type Support, type WallInput as WallAnalysisInput, type WallType } from './wall';

export type WallCode = 'ACI318' | 'EC2' | 'BS8110';
export type { Support, WallType };

export const WALL_CODES: Record<
  WallCode,
  { name: string; cube: boolean; gammaC: number; gammaS: number; deadFactor: number; liveFactor: number }
> = {
  ACI318: { name: 'ACI 318', cube: false, gammaC: 1.0, gammaS: 1 / 0.9, deadFactor: 1.2, liveFactor: 1.6 },
  EC2: { name: 'Eurocode 2', cube: false, gammaC: 1.5, gammaS: 1.15, deadFactor: 1.35, liveFactor: 1.5 },
  BS8110: { name: 'BS 8110', cube: true, gammaC: 1.5, gammaS: 1.05, deadFactor: 1.4, liveFactor: 1.6 },
};

export interface WallDesignInput {
  code: WallCode;
  type: WallType;
  support: Support;
  length: number;      // m
  height: number;      // m
  thickness: number;   // mm
  cover: number;       // mm
  layers: 1 | 2;
  phi: number;         // deg (soil friction angle)
  gamma: number;       // kN/m³
  surcharge: number;   // kN/m²
  fc: number;          // MPa
  fy: number;          // MPa
  Pu: number;          // kN (total axial load)
  Mu: number;          // kNm (in-plane moment for shear wall)
  Vu: number;          // kN (in-plane shear for shear wall)
  vDiam: number;       // mm
  vSpacing: number;    // mm
  hDiam: number;       // mm
  hSpacing: number;    // mm
}

export interface WallDesignResult {
  analysis: ReturnType<typeof analyseWall>;
  asVertReq: number;   // mm²/m (both faces combined)
  asVertProv: number;  // mm²/m
  asHorizReq: number;  // mm²/m
  asHorizProv: number; // mm²/m
  concreteM3: number;
  steelKg: number;
  problems: string[];
  notes: string[];
}

function need(ok: boolean, message: string): asserts ok {
  if (!ok) throw new Error(message);
}

export function toWallAnalysisInput(i: WallDesignInput): WallAnalysisInput {
  return {
    code: i.code,
    type: i.type,
    support: i.support,
    length: i.length * 1000,
    height: i.height * 1000,
    thickness: i.thickness,
    cover: i.cover,
    phi: i.phi,
    gamma: i.gamma,
    surcharge: i.surcharge,
    vDiam: i.vDiam,
    vSpacing: i.vSpacing,
    hDiam: i.hDiam,
    hSpacing: i.hSpacing,
    layers: i.layers,
    fc: i.fc,
    fy: i.fy,
    Pu: i.Pu,
    Mu: i.Mu,
    Vu: i.Vu,
  };
}

export function designWall(i: WallDesignInput): WallDesignResult {
  need(i.length > 0 && i.height > 0, 'Enter positive wall length and height (m)');
  need(i.thickness >= 100 && i.thickness <= 2000, 'Thickness must be 100 to 2000 mm');
  need(i.cover > 0 && i.vDiam >= 8 && i.hDiam >= 8, 'Enter valid cover and bar diameters');
  need(i.vSpacing >= 50 && i.hSpacing >= 50, 'Bar spacing must be at least 50 mm');
  need(i.fc >= 15 && i.fc <= 80 && i.fy >= 250 && i.fy <= 600, 'Check concrete (15–80 MPa) and steel (250–600 MPa)');

  const analysis = analyseWall(toWallAnalysisInput(i));
  const rules = WALL_CODES[i.code];

  const vArea = (Math.PI * i.vDiam ** 2) / 4;
  const hArea = (Math.PI * i.hDiam ** 2) / 4;
  const asVertProv = (1000 / i.vSpacing) * vArea * i.layers;
  const asHorizProv = (1000 / i.hSpacing) * hArea * i.layers;

  const minVertPct = i.code === 'ACI318' ? 0.12 : i.code === 'EC2' ? 0.2 : 0.4;
  const minHorizPct = i.code === 'ACI318' ? 0.2 : i.code === 'EC2' ? 0.1 : 0.25;
  const asVertReq = (minVertPct / 100) * 1000 * i.thickness;
  const asHorizReq = Math.max((minHorizPct / 100) * 1000 * i.thickness, 0.25 * asVertReq);

  const problems: string[] = [];
  for (const c of analysis.checks) {
    if (!c.pass) {
      problems.push(`${c.name}: demand ${c.demand} ${c.unit} exceeds/fails limit ${c.limit} ${c.unit}.`);
    }
  }
  if (asVertProv < asVertReq) {
    problems.push(`Vertical steel provided (${asVertProv.toFixed(0)} mm²/m) is below minimum (${asVertReq.toFixed(0)} mm²/m).`);
  }
  if (asHorizProv < asHorizReq) {
    problems.push(`Horizontal steel provided (${asHorizProv.toFixed(0)} mm²/m) is below minimum (${asHorizReq.toFixed(0)} mm²/m).`);
  }

  const concreteM3 = (i.length * i.height * i.thickness) / 1e3;
  const vertBars = (Math.floor((i.length * 1000) / i.vSpacing) + 1) * i.layers;
  const horizBars = (Math.floor((i.height * 1000) / i.hSpacing) + 1) * i.layers;
  const steelKg = (vertBars * i.height * vArea + horizBars * i.length * hArea) * 7850e-6;

  const notes = [
    ...analysis.notes,
    `Factors (${rules.name}): γc/φ basis mapped for ${rules.cube ? 'cube' : 'cylinder'} concrete strength.`,
  ];

  return {
    analysis,
    asVertReq,
    asVertProv,
    asHorizReq,
    asHorizProv,
    concreteM3,
    steelKg,
    problems,
    notes,
  };
}

export function suggestWallThickness(input: WallDesignInput): number | null {
  for (let thickness = 150; thickness <= 900; thickness += 25) {
    try {
      const res = designWall({ ...input, thickness });
      if (res.problems.length === 0) return thickness;
    } catch {
      // too thin to satisfy cover/geometry checks
    }
  }
  return null;
}
