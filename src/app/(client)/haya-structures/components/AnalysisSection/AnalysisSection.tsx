'use client';

import { useState } from 'react';
import BeamAnalysisTool from './BeamAnalysisTool';
import ColumnAnalysisTool from './ColumnAnalysisTool';
import FoundationAnalysisTool from './FoundationAnalysisTool';
import FrameAnalysisTool from './FrameAnalysisTool';
import SlabAnalysisTool from './SlabAnalysisTool';
import TrussAnalysisTool from './TrussAnalysisTool';
import WallAnalysisTool from './WallAnalysisTool';

const ELEMENTS = [
  { id: 'beam', label: 'Beams', Tool: BeamAnalysisTool },
  { id: 'column', label: 'Columns', Tool: ColumnAnalysisTool },
  { id: 'slab', label: 'Slabs', Tool: SlabAnalysisTool },
  { id: 'wall', label: 'Walls', Tool: WallAnalysisTool },
  { id: 'truss', label: 'Trusses', Tool: TrussAnalysisTool },
  { id: 'foundation', label: 'Foundations', Tool: FoundationAnalysisTool },
  { id: 'frame', label: 'Frames', Tool: FrameAnalysisTool },
] as const;

type ElementType = (typeof ELEMENTS)[number]['id'];

export default function AnalysisSection() {
  const [activeElement, setActiveElement] = useState<ElementType>('beam');
  const { Tool } = ELEMENTS.find((el) => el.id === activeElement)!;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap justify-center gap-2">
        {ELEMENTS.map((el) => (
          <button
            key={el.id}
            type="button"
            onClick={() => setActiveElement(el.id)}
            aria-pressed={activeElement === el.id}
            className={`rounded-full border px-5 py-2 text-sm font-semibold transition-all duration-300 ${
              activeElement === el.id
                ? 'border-sky-500 bg-sky-500 text-slate-950 shadow-lg shadow-sky-500/30'
                : 'border-slate-800 bg-slate-900 text-slate-300 hover:-translate-y-0.5 hover:border-sky-400 hover:text-white'
            }`}
          >
            {el.label}
          </button>
        ))}
      </div>

      <div key={activeElement} className="page-in">
        <Tool />
      </div>
    </div>
  );
}