'use client';

import { useEffect, useState } from 'react';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';

import AnalysisSection from './components/AnalysisSection/AnalysisSection';
import ConsultancySection from './components/ConsultancySection1/ConsultancySection1';
import DesignSection from './components/DesignSection/DesignSection';
import ProjectsSection from './components/ProjectsSection/ProjectsSection';

const SECTIONS = [
  {
    id: 'analysis',
    name: 'Analysis',
    text: 'Beams, columns, slabs, walls, trusses, foundations and frames.',
    icon: 'M3 8h18M5 8l-2 6h4L5 8Zm14 0l-2 6h4l-2-6ZM9 20h6M12 4v16',
  },
  {
    id: 'design',
    name: 'Design',
    text: 'Size members and prepare reinforcement schedules.',
    icon: 'M4 20l4-1L19 8l-3-3L5 16l-1 4ZM14 7l3 3M12 20h8',
  },
  {
    id: 'consultancy',
    name: 'Consultancy',
    text: 'Get engineering advice and talk to us about your work.',
    icon: 'M4 5h16v11H9l-5 4V5ZM8 9h8M8 12h5',
  },
  {
    id: 'projects',
    name: 'Projects',
    text: 'See the work we have done, with photos and details.',
    icon: 'M4 21V5l8-2v18M12 9h8v12M2 21h20M7 8h2M7 12h2M7 16h2M15 13h2M15 17h2',
  },
] as const;

type SectionId = (typeof SECTIONS)[number]['id'];

function sectionFromHash(): SectionId | null {
  const hash = window.location.hash.replace('#', '');
  return SECTIONS.find((s) => s.id === hash)?.id ?? null;
}

function Icon({ path, className }: { path: string; className: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d={path} />
    </svg>
  );
}

export default function HayaStructuresHub() {
  const [active, setActive] = useState<SectionId | null>(null);

  // The address holds the open section, so Back and shared links work
  useEffect(() => {
    const sync = () => {
      setActive(sectionFromHash());
      window.scrollTo({ top: 0 });
    };
    sync();
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100">
      <SiteHeader initials="HS" nameFirst="Haya" nameSecond="Structures" accent="sky" />

      {active && (
        <nav className="sticky top-[53px] z-30 border-b border-slate-800 bg-slate-950/90 backdrop-blur">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex gap-2 overflow-x-auto">
            <a href="#" className="shrink-0 px-4 py-2 text-sm text-slate-400 hover:text-white">
              All sections
            </a>
            {SECTIONS.map((s) => (
              <a
                key={s.id}
                href={`#${s.id}`}
                aria-current={active === s.id ? 'page' : undefined}
                className={`shrink-0 flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold ${
                  active === s.id
                    ? 'bg-sky-500 text-slate-950'
                    : 'text-slate-300 hover:bg-slate-900'
                }`}
              >
                <Icon path={s.icon} className="w-4 h-4" />
                {s.name}
              </a>
            ))}
          </div>
        </nav>
      )}

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {!active ? (
          <div className="space-y-8 py-6">
            <div className="max-w-2xl space-y-3">
              <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-white">
                Haya Structures
              </h1>
              <p className="text-base text-slate-400">
                Structural engineering tools, advice and project work in one place.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {SECTIONS.map((s) => (
                <a
                  key={s.id}
                  href={`#${s.id}`}
                  className="group rounded-2xl border border-slate-800 bg-slate-900 p-6 sm:p-8 hover:border-sky-400 focus-visible:border-sky-400 transition-colors"
                >
                  <Icon path={s.icon} className="w-10 h-10 text-sky-400" />
                  <h2 className="mt-5 text-xl font-extrabold text-white">{s.name}</h2>
                  <p className="mt-1 text-sm text-slate-400">{s.text}</p>
                </a>
              ))}
            </div>
          </div>
        ) : (
          <div key={active} className="page-in">
            {active === 'analysis' && <AnalysisSection />}
            {active === 'design' && <DesignSection />}
            {active === 'consultancy' && <ConsultancySection />}
            {active === 'projects' && <ProjectsSection />}
          </div>
        )}
      </main>

      <SiteFooter name="Haya Structures" background="#06182b" />
    </div>
  );
}