import {
  analyseFrame,
  buildFrame,
  sectionProps,
  type Code as FrameCode,
  type FrameInput,
  type SectionType,
} from '@/lib/structural/frame';

export type { FrameCode, FrameInput, SectionType };

export interface FrameDesignInput extends FrameInput {
  driftLimitRatio: number;
  sagLimitRatio: number;
  targetRatio: number;
}

export interface SectionCandidate {
  section: SectionType;
  b: number;
  h: number;
  t: number;
  tw: number;
  label: string;
}

export const FRAME_CANDIDATES: SectionCandidate[] = [
  { section: 'IBEAM', b: 160, h: 250, t: 9, tw: 6, label: 'I-beam 250×160' },
  { section: 'IBEAM', b: 200, h: 300, t: 10, tw: 6.5, label: 'I-beam 300×200' },
  { section: 'IBEAM', b: 220, h: 350, t: 12, tw: 7.5, label: 'I-beam 350×220' },
  { section: 'IBEAM', b: 260, h: 400, t: 13, tw: 8.5, label: 'I-beam 400×260' },
  { section: 'RHS', b: 180, h: 260, t: 10, tw: 10, label: 'RHS 260×180×10' },
  { section: 'RHS', b: 200, h: 300, t: 12, tw: 12, label: 'RHS 300×200×12' },
  { section: 'CHS', b: 219, h: 219, t: 10, tw: 10, label: 'CHS 219×10' },
  { section: 'CHS', b: 273, h: 273, t: 12.5, tw: 12.5, label: 'CHS 273×12.5' },
];

export interface FrameDesignResult {
  analysis: ReturnType<typeof analyseFrame>;
  props: ReturnType<typeof sectionProps>;
  driftLimitMm: number;
  sagLimitMm: number;
  governingMemberId: number;
  governingRatio: number;
  failingMembers: number;
  problems: string[];
}

export function designFrame(input: FrameDesignInput): FrameDesignResult {
  const props = sectionProps(input);
  const analysis = analyseFrame(input);

  const driftLimitMm = (input.storyHeight * 1000) / Math.max(input.driftLimitRatio, 1);
  const baySpanM = input.spanX / Math.max(input.baysX, 1);
  const sagLimitMm = (baySpanM * 1000) / Math.max(input.sagLimitRatio, 1);

  let governing = analysis.forces[0];
  let failingMembers = 0;
  for (const f of analysis.forces) {
    if (!f.pass) failingMembers += 1;
    if (!governing || f.ratio > governing.ratio) governing = f;
  }

  const problems: string[] = [];
  if (!analysis.pass) {
    problems.push(`${failingMembers} member(s) exceed strength/shear checks (max ratio ${analysis.maxRatio.toFixed(2)}).`);
  }
  if (analysis.drift > driftLimitMm) {
    problems.push(`Storey drift ${analysis.drift.toFixed(1)} mm exceeds H/${input.driftLimitRatio} (${driftLimitMm.toFixed(1)} mm).`);
  }
  if (analysis.sag > sagLimitMm) {
    problems.push(`Beam sag ${analysis.sag.toFixed(1)} mm exceeds L/${input.sagLimitRatio} (${sagLimitMm.toFixed(1)} mm).`);
  }

  return {
    analysis,
    props,
    driftLimitMm,
    sagLimitMm,
    governingMemberId: governing?.id ?? 0,
    governingRatio: governing?.ratio ?? analysis.maxRatio,
    failingMembers,
    problems,
  };
}

export function suggestFrameSection(input: FrameDesignInput): SectionCandidate | null {
  for (const c of FRAME_CANDIDATES) {
    try {
      const next: FrameDesignInput = { ...input, section: c.section, b: c.b, h: c.h, t: c.t, tw: c.tw };
      const res = designFrame(next);
      if (res.problems.length === 0 && res.governingRatio <= input.targetRatio) return c;
    } catch {
      // candidate invalid for current frame geometry
    }
  }
  return null;
}

export function previewFrameModel(input: FrameInput) {
  return buildFrame(input);
}
