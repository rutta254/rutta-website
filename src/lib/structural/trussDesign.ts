import {
  analyseTruss,
  buildTruss,
  is3D,
  sectionProps,
  type Code as TrussCode,
  type SectionType as TrussSectionType,
  type Shape as TrussShape,
  type TrussInput,
} from '@/lib/structural/truss';

export type { TrussCode, TrussInput, TrussSectionType, TrussShape };
export { is3D };

export interface TrussDesignInput extends TrussInput {
  deflectionLimitRatio: number;
  targetRatio: number;
}

export interface TrussSectionCandidate {
  section: TrussSectionType;
  b: number;
  h: number;
  t: number;
  tw: number;
  label: string;
}

export const TRUSS_CANDIDATES: TrussSectionCandidate[] = [
  { section: 'RHS', b: 80, h: 100, t: 5, tw: 5, label: 'RHS 100×80×5' },
  { section: 'RHS', b: 100, h: 120, t: 6, tw: 6, label: 'RHS 120×100×6' },
  { section: 'RHS', b: 120, h: 150, t: 8, tw: 8, label: 'RHS 150×120×8' },
  { section: 'CHS', b: 88.9, h: 88.9, t: 5, tw: 5, label: 'CHS 88.9×5' },
  { section: 'CHS', b: 114.3, h: 114.3, t: 6, tw: 6, label: 'CHS 114.3×6' },
  { section: 'ANGLE', b: 80, h: 80, t: 8, tw: 8, label: 'L 80×80×8' },
  { section: 'ANGLE', b: 100, h: 100, t: 10, tw: 10, label: 'L 100×100×10' },
  { section: 'IBEAM', b: 120, h: 180, t: 8, tw: 5.5, label: 'I-beam 180×120' },
];

export interface TrussDesignResult {
  analysis: ReturnType<typeof analyseTruss>;
  props: ReturnType<typeof sectionProps>;
  deflectionLimitMm: number;
  slendernessLimit: number;
  governingMemberId: number;
  governingRatio: number;
  maxSlenderness: number;
  failingMembers: number;
  problems: string[];
}

export function designTruss(input: TrussDesignInput): TrussDesignResult {
  const props = sectionProps(input);
  const analysis = analyseTruss(input);

  const deflectionLimitMm = (input.span * 1000) / Math.max(input.deflectionLimitRatio, 1);
  const slendernessLimit = input.code === 'BS5950' ? 180 : 200;

  let governing = analysis.forces[0];
  let failingMembers = 0;
  let maxSlenderness = 0;
  for (const f of analysis.forces) {
    if (!f.pass) failingMembers += 1;
    if (f.slenderness > maxSlenderness) maxSlenderness = f.slenderness;
    if (!governing || f.ratio > governing.ratio) governing = f;
  }

  const problems: string[] = [];
  if (!analysis.pass) {
    problems.push(`${failingMembers} member(s) fail strength or slenderness (max ratio ${analysis.maxRatio.toFixed(2)}).`);
  }
  if (maxSlenderness > slendernessLimit) {
    problems.push(`Peak slenderness ${maxSlenderness.toFixed(0)} exceeds ${slendernessLimit} limit.`);
  }
  if (analysis.deflection > deflectionLimitMm) {
    problems.push(
      `Deflection ${analysis.deflection.toFixed(1)} mm exceeds L/${input.deflectionLimitRatio} (${deflectionLimitMm.toFixed(1)} mm).`
    );
  }

  return {
    analysis,
    props,
    deflectionLimitMm,
    slendernessLimit,
    governingMemberId: governing?.id ?? 0,
    governingRatio: governing?.ratio ?? analysis.maxRatio,
    maxSlenderness,
    failingMembers,
    problems,
  };
}

export function suggestTrussSection(input: TrussDesignInput): TrussSectionCandidate | null {
  for (const c of TRUSS_CANDIDATES) {
    try {
      const next: TrussDesignInput = { ...input, section: c.section, b: c.b, h: c.h, t: c.t, tw: c.tw };
      const res = designTruss(next);
      if (res.problems.length === 0 && res.governingRatio <= input.targetRatio) return c;
    } catch {
      // candidate invalid for current truss geometry
    }
  }
  return null;
}

export function previewTrussModel(input: TrussInput) {
  return buildTruss(input);
}
