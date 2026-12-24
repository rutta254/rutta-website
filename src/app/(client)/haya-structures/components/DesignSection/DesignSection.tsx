'use client';

import { useState } from 'react';
import BeamDesignTool from './BeamDesignTool';
import ColumnDesignTool from './ColumnDesignTool';
import SlabDesignTool from './SlabDesignTool';
import FoundationDesignTool from './FoundationDesignTool';
import WallTool from '../AnalysisSection/WallAnalysisTool';
import TrussTool from '../AnalysisSection/TrussAnalysisTool';
import FrameTool from '../AnalysisSection/FrameAnalysisTool';

// Foundations, beams, columns and slabs have their own design tools. The rest use the analysis tools until they are built
const ELEMENTS = [
  { id: 'foundation', label: 'Foundations', Tool: FoundationDesignTool },
  { id: 'beam', label: 'Beams', Tool: BeamDesignTool },
  { id: 'column', label: 'Columns', Tool: ColumnDesignTool },
  { id: 'slab', label: 'Slabs', Tool: SlabDesignTool },
  { id: 'wall', label: 'Walls', Tool: WallTool },
  { id: 'truss', label: 'Trusses', Tool: TrussTool },
  { id: 'frame', label: 'Frames', Tool: FrameTool },
] as const;

type ElementType = (typeof ELEMENTS)[number]['id'];

export default function DesignSection() {
  const [active, setActive] = useState<ElementType>('beam');
  // Tools stay loaded once opened, so their inputs are kept
  const [opened, setOpened] = useState<ElementType[]>(['beam']);

  const open = (id: ElementType) => {
    setActive(id);
    setOpened((list) => (list.includes(id) ? list : [...list, id]));
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap justify-center gap-2">
        {ELEMENTS.map((el) => (
          <button
            key={el.id}
            type="button"
            onClick={() => open(el.id)}
            aria-pressed={active === el.id}
            className={`rounded-full border px-5 py-2 text-sm font-semibold transition-all duration-300 ${
              active === el.id
                ? 'border-sky-500 bg-sky-500 text-slate-950 shadow-lg shadow-sky-500/30'
                : 'border-slate-800 bg-slate-900 text-slate-300 hover:-translate-y-0.5 hover:border-sky-400 hover:text-white'
            }`}
          >
            {el.label}
          </button>
        ))}
      </div>

      {ELEMENTS.filter((el) => opened.includes(el.id)).map(({ id, Tool }) => (
        <div key={id} hidden={active !== id} className="page-in">
          <Tool />
        </div>
      ))}
    </div>
  );
}