'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { FaArrowLeft, FaCloud, FaFilm } from 'react-icons/fa6';

type SelectedToggle = 'cloudmore' | 'venetia';

export default function MrUniverseClientPage() {
  const router = useRouter();
  const [selectedToggle, setSelectedToggle] = useState<SelectedToggle>('cloudmore');

  const handleCloudMoreClick = () => {
    setSelectedToggle('cloudmore');
    router.push('/cloudmore-collections');
  };

  const handleVenetiaClick = () => {
    setSelectedToggle('venetia');
  };

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 px-4 py-12 sm:px-8 flex flex-col items-center justify-center">
      <div className="w-full max-w-3xl mx-auto flex flex-col items-center text-center space-y-10">
        <header className="w-full flex flex-col items-center space-y-3 border-b border-slate-800 pb-7">
          <Link
            href="/hub"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-400 hover:underline"
          >
            <FaArrowLeft /> Back to Hub
          </Link>
          <h1 className="text-4xl sm:text-5xl font-black text-white tracking-tight">
            Mr. <span className="text-amber-400">Universe</span>
          </h1>
          <p className="text-sm text-slate-400 max-w-xl">
            Choose a module to open its dedicated workspace.
          </p>
        </header>

        {/* Two Centered Toggles Only */}
        <section className="w-full grid grid-cols-1 sm:grid-cols-2 gap-5">
          <button
            type="button"
            onClick={handleCloudMoreClick}
            className={`rounded-2xl border p-7 flex flex-col items-center text-center gap-3 transition cursor-pointer ${
              selectedToggle === 'cloudmore'
                ? 'bg-amber-500/15 border-amber-400 text-white shadow-lg shadow-amber-500/10'
                : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-amber-400/60'
            }`}
          >
            <span className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center text-amber-400 text-xl">
              <FaFilm />
            </span>
            <span className="text-lg font-black">CloudMore</span>
            <span className="text-xs text-slate-400">
              Opens the CloudMore streaming &amp; catalog page directly.
            </span>
            <span className="text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-slate-950 border border-slate-700 text-amber-300">
              Open Page &rarr;
            </span>
          </button>

          <button
            type="button"
            onClick={handleVenetiaClick}
            aria-pressed={selectedToggle === 'venetia'}
            className={`rounded-2xl border p-7 flex flex-col items-center text-center gap-3 transition cursor-pointer ${
              selectedToggle === 'venetia'
                ? 'bg-amber-500/15 border-amber-400 text-white shadow-lg shadow-amber-500/10'
                : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-amber-400/60'
            }`}
          >
            <span className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center text-amber-400 text-xl">
              <FaCloud />
            </span>
            <span className="text-lg font-black">Venetia</span>
            <span className="text-xs text-slate-400">
              Cloud engineering, market/FX alerts &amp; bot routing toggle.
            </span>
            <span className="text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-slate-950 border border-slate-700 text-slate-200">
              {selectedToggle === 'venetia' ? 'Selected' : 'Toggle'}
            </span>
          </button>
        </section>
      </div>
    </main>
  );
}
