'use client';

import { useEffect, useState } from 'react';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';

// Standalone component imports
import AnalysisSection from './components/AnalysisSection/AnalysisSection';
import ConsultancySection from './components/ConsultancySection1/ConsultancySection1';
import DesignSection from './components/DesignSection/DesignSection';
import ProjectsSection from './components/ProjectsSection/ProjectsSection';

const TABS = ['analysis', 'design', 'consultancy', 'projects'] as const;
type Tab = (typeof TABS)[number];

const STRUCTURES_COLORS = ['#020617', '#06182b'];

function tabFromHash(): Tab {
  const hash = window.location.hash.replace('#', '');
  return (TABS as readonly string[]).includes(hash) ? (hash as Tab) : 'analysis';
}

export default function HayaStructuresHub() {
  const [activeTab, setActiveTab] = useState<Tab>('analysis');

  // Open the tab named in the address (e.g. /haya-structures#design),
  // and follow the browser's Back / Forward buttons.
  useEffect(() => {
    setActiveTab(tabFromHash());
    const onHashChange = () => setActiveTab(tabFromHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const selectTab = (tab: Tab) => {
    if (tab === activeTab) return;
    window.location.hash = tab; // adds a history entry and triggers the listener above
  };

  return (
    <div
      className="min-h-screen flex flex-col text-slate-100 overflow-x-hidden"
      style={{ backgroundColor: STRUCTURES_COLORS[0] }}
    >
      <SiteHeader
        initials="HS"
        nameFirst="Haya"
        nameSecond="Structures"
        accent="sky"
      />

      {/* Title + tabs */}
      <div className="border-b border-slate-900 bg-slate-950/70 backdrop-blur-md sticky top-[53px] z-30">
        <div className="max-w-7xl mx-auto px-6 py-4 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              Haya <span className="text-sky-400">Structures</span> Suite
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-1">
              Integrated Structural Engineering &amp; Finite Element Analysis Platform
            </p>
          </div>

          <div
            role="tablist"
            className="flex bg-slate-900/80 p-1.5 rounded-xl border border-slate-800 gap-1 overflow-x-auto"
          >
            {TABS.map((tab) => (
              <button
                key={tab}
                role="tab"
                aria-selected={activeTab === tab}
                onClick={() => selectTab(tab)}
                className={`px-4 py-2 rounded-lg text-sm font-semibold capitalize whitespace-nowrap transition ${
                  activeTab === tab
                    ? 'bg-sky-500 text-slate-950 shadow-md'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Tab content */}
      <main
        className="flex-1 px-6 py-8"
        style={{
          background: `linear-gradient(to bottom, ${STRUCTURES_COLORS[0]}, ${STRUCTURES_COLORS[1]})`,
        }}
      >
        <div key={activeTab} className="max-w-7xl mx-auto page-in">
          {activeTab === 'analysis' && <AnalysisSection />}
          {activeTab === 'design' && <DesignSection />}
          {activeTab === 'consultancy' && <ConsultancySection />}
          {activeTab === 'projects' && <ProjectsSection />}
        </div>
      </main>

      <SiteFooter name="Haya Structures" background={STRUCTURES_COLORS[1]} />
    </div>
  );
}