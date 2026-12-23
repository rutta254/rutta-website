// Beam analysis (Euler-Bernoulli, constant EI).
// Units: m, kN, kN/m, kNm, E in Pa, I in m^4, deflection in mm (negative = down).
// Sagging bending moment is positive. Applied moments are positive clockwise.

export type SupportType = 'simply_supported' | 'cantilever' | 'fixed_fixed' | 'propped_cantilever';

export interface BeamPointLoad {
  type: 'point';
  magnitude: number;
  position: number;
}

export interface BeamUDL {
  type: 'udl';
  intensity: number;
  start: number;
  end: number;
}

// Rises from zero at "start" to "intensity" at "end"
export interface BeamTriangularLoad {
  type: 'triangular';
  intensity: number;
  start: number;
  end: number;
}

export interface BeamMomentLoad {
  type: 'moment';
  magnitude: number;
  position: number;
}

export type BeamLoad = BeamPointLoad | BeamUDL | BeamTriangularLoad | BeamMomentLoad;

export interface BeamAnalysisRequest {
  element_type: 'beam';
  span: number;
  support: SupportType;
  loads: BeamLoad[];
  material?: {
    modulus?: number;
  };
  section?: {
    moment_of_inertia?: number;
  };
}

export interface BeamAnalysisResult {
  element_type: 'beam';
  span: number;
  support: SupportType;
  loads: BeamLoad[];
  total_load: number;
  reactions: {
    R_A: number;
    R_B: number;
    M_A: number;
    M_B: number;
  };
  critical_values: {
    max_shear_force: number;
    max_bending_moment: number;
    max_deflection_mm: number | null;
  };
  x_coords: number[];
  shear_force: number[];
  bending_moment: number[];
  deflection_mm: number[];
  material: {
    modulus: number;
  };
  section: {
    moment_of_inertia: number;
  };
}

const DEFAULT_MODULUS = 210e9;
const DEFAULT_MOI = 8.3e-5;
const SEGMENTS = 200;

function assertNumber(value: unknown, name: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new Error(`${name} must be a finite number`);
  }
  return value;
}

function normalizeBeamLoad(load: BeamLoad, span: number): BeamLoad {
  if (load.type === 'point' || load.type === 'moment') {
    const magnitude = assertNumber(load.magnitude, 'Load magnitude');
    const position = assertNumber(load.position, 'Load position');
    if (position < 0 || position > span) {
      throw new Error('Load position must be on the beam');
    }
    return { type: load.type, magnitude, position };
  }

  if (load.type === 'udl' || load.type === 'triangular') {
    const intensity = assertNumber(load.intensity, 'Load intensity');
    const start = assertNumber(load.start, 'Load start');
    const end = assertNumber(load.end, 'Load end');
    if (start < 0 || end > span || start >= end) {
      throw new Error('Distributed load must start and end inside the span');
    }
    return { type: load.type, intensity, start, end };
  }

  throw new Error('Unsupported beam load type');
}

const FACTORIAL = [1, 1, 2, 6, 24, 120];

// Macaulay bracket <x - a>^n / n!
function bracket(x: number, a: number, n: number): number {
  return x < a ? 0 : Math.pow(x - a, n) / FACTORIAL[n];
}

// Effect of the loads to the left of x.
// order 0 = shear, 1 = moment, 2 = slope term, 3 = deflection term
function loadTerm(loads: BeamLoad[], x: number, order: 0 | 1 | 2 | 3): number {
  let total = 0;
  for (const load of loads) {
    if (load.type === 'point') {
      total += load.magnitude * bracket(x, load.position, order);
    } else if (load.type === 'moment') {
      if (order > 0) total -= load.magnitude * bracket(x, load.position, order - 1);
    } else {
      const w1 = load.type === 'udl' ? load.intensity : 0;
      const w2 = load.intensity;
      const k = (w2 - w1) / (load.end - load.start);
      total +=
        w1 * bracket(x, load.start, order + 1) +
        k * bracket(x, load.start, order + 2) -
        w2 * bracket(x, load.end, order + 1) -
        k * bracket(x, load.end, order + 2);
    }
  }
  return total;
}

function round(value: number): number {
  const r = Number(value.toFixed(6));
  return r === 0 ? 0 : r;
}

export function analyzeBeam(request: BeamAnalysisRequest): BeamAnalysisResult {
  const L = assertNumber(request.span, 'Beam span');
  if (L <= 0) throw new Error('Beam span must be greater than zero');

  if (!Array.isArray(request.loads) || request.loads.length === 0) {
    throw new Error('Add at least one load');
  }

  const loads = request.loads.map((load) => normalizeBeamLoad(load, L));
  const E = request.material?.modulus ?? DEFAULT_MODULUS;
  const I = request.section?.moment_of_inertia ?? DEFAULT_MOI;
  if (!(E > 0) || !(I > 0)) throw new Error('E and I must be greater than zero');

  const totalLoad = loads.reduce((sum, load) => {
    if (load.type === 'point') return sum + load.magnitude;
    if (load.type === 'udl') return sum + load.intensity * (load.end - load.start);
    if (load.type === 'triangular') return sum + 0.5 * load.intensity * (load.end - load.start);
    return sum;
  }, 0);

  const ML = loadTerm(loads, L, 1);
  const S1 = loadTerm(loads, L, 2);
  const S2 = loadTerm(loads, L, 3);

  // R0 and M0 are the shear and moment at the left end; C1 is the slope there times EI
  let R0 = 0;
  let M0 = 0;
  let C1 = 0;

  switch (request.support) {
    case 'simply_supported':
      R0 = ML / L;
      C1 = (S2 - (R0 * L ** 3) / 6) / L;
      break;
    case 'cantilever':
      R0 = totalLoad;
      M0 = ML - R0 * L;
      break;
    case 'fixed_fixed': {
      const det = -(L ** 4) / 12;
      M0 = (S1 * (L ** 3 / 6) - S2 * (L ** 2 / 2)) / det;
      R0 = (L * S2 - (L ** 2 / 2) * S1) / det;
      break;
    }
    case 'propped_cantilever': {
      const det = -(L ** 3) / 3;
      M0 = (ML * (L ** 3 / 6) - L * S2) / det;
      R0 = (S2 - (L ** 2 / 2) * ML) / det;
      break;
    }
    default:
      throw new Error('Unsupported support type');
  }

  // Even points, plus both sides of every load so jumps show correctly
  const points = new Set<number>();
  for (let i = 0; i <= SEGMENTS; i++) points.add((L * i) / SEGMENTS);
  for (const load of loads) {
    const edges = 'position' in load ? [load.position] : [load.start, load.end];
    for (const a of edges) {
      points.add(a);
      if (a > 0) points.add(a - 1e-9);
    }
  }
  const xs = [...points].sort((a, b) => a - b);

  const shear = xs.map((x) => R0 - loadTerm(loads, x, 0));
  const moment = xs.map((x) => M0 + R0 * x - loadTerm(loads, x, 1));
  const deflection = xs.map((x) => {
    const EIv = C1 * x + (M0 * x ** 2) / 2 + (R0 * x ** 3) / 6 - loadTerm(loads, x, 3);
    return ((EIv * 1000) / (E * I)) * 1000; // mm
  });

  const maxAbs = (values: number[]) => round(Math.max(...values.map(Math.abs)));
  const fixedAtB = request.support === 'fixed_fixed';

  return {
    element_type: 'beam',
    span: L,
    support: request.support,
    loads,
    total_load: round(totalLoad),
    reactions: {
      R_A: round(R0),
      R_B: request.support === 'cantilever' ? 0 : round(totalLoad - R0),
      M_A: round(M0),
      M_B: fixedAtB ? round(M0 + R0 * L - ML) : 0,
    },
    critical_values: {
      max_shear_force: maxAbs(shear),
      max_bending_moment: maxAbs(moment),
      max_deflection_mm: maxAbs(deflection),
    },
    x_coords: xs.map(round),
    shear_force: shear.map(round),
    bending_moment: moment.map(round),
    deflection_mm: deflection.map(round),
    material: { modulus: E },
    section: { moment_of_inertia: I },
  };
}