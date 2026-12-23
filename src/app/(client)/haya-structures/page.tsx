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
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    sync();
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100">
      <SiteHeader initials="HS" nameFirst="Haya" nameSecond="Structures" accent="sky" />

      {active && (
        <nav className="sticky top-[53px] z-30 border-b border-slate-800/70 bg-slate-950/85 backdrop-blur">
          <div className="overflow-x-auto px-4 py-3">
            <div className="mx-auto flex w-max gap-1 rounded-full border border-slate-800 bg-slate-900/60 p-1">
              <a
                href="#"
                className="rounded-full px-4 py-2 text-sm text-slate-400 transition-colors hover:text-white"
              >
                Overview
              </a>
              {SECTIONS.map((s) => (
                <a
                  key={s.id}
                  href={`#${s.id}`}
                  aria-current={active === s.id ? 'page' : undefined}
                  className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-all duration-300 ${
                    active === s.id
                      ? 'bg-sky-500 text-slate-950 shadow-lg shadow-sky-500/30'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <Icon path={s.icon} className="h-4 w-4" />
                  {s.name}
                </a>
              ))}
            </div>
          </div>
        </nav>
      )}

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
        {!active ? (
          <div className="page-in relative flex min-h-[70vh] flex-col items-center justify-center gap-12 py-10 text-center">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'radial-gradient(ellipse at 50% 30%, rgba(14,165,233,0.14), transparent 65%)',
              }}
            />

            <div className="relative max-w-3xl space-y-4">
              <h1 className="text-4xl font-black tracking-tight text-white sm:text-6xl">
                Build with <span className="text-sky-400">confidence</span>
              </h1>
              <p className="text-base text-slate-400 sm:text-lg">
                Structural engineering tools, advice and project work in one place.
              </p>
            </div>

            <div className="relative grid w-full max-w-6xl grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {SECTIONS.map((s) => (
                <a
                  key={s.id}
                  href={`#${s.id}`}
                  className="group flex flex-col items-center rounded-3xl border border-slate-800 bg-slate-900/70 p-8 transition-all duration-300 hover:-translate-y-2 hover:border-sky-400 hover:shadow-2xl hover:shadow-sky-500/20 focus-visible:-translate-y-2 focus-visible:border-sky-400"
                >
                  <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-sky-500/10 text-sky-400 transition-colors duration-300 group-hover:bg-sky-500 group-hover:text-slate-950">
                    <Icon path={s.icon} className="h-8 w-8" />
                  </span>
                  <h2 className="mt-5 text-xl font-extrabold text-white">{s.name}</h2>
                  <p className="mt-2 text-sm leading-relaxed text-slate-400">{s.text}</p>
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