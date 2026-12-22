'use client';

import Link from 'next/link';
import { useState } from 'react';
import { FaCloud, FaFilm } from 'react-icons/fa6';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';

// Page colours, top to bottom (deep navy fading into amber-brown).
const MU_COLORS = ['#020617', '#2a1604', '#451a03'];

export default function MrUniverseClientPage() {
  const [venetiaSelected, setVenetiaSelected] = useState(false);

  return (
    <div
      className="min-h-screen flex flex-col text-slate-100 overflow-x-hidden"
      style={{ backgroundColor: MU_COLORS[0] }}
    >
      <SiteHeader
        initials="MU"
        nameFirst="Mr."
        nameSecond="Universe"
        accent="amber"
      />

      <main
        className="flex-1 flex items-center justify-center px-4 sm:px-8 py-12"
        style={{
          background: `linear-gradient(to bottom, ${MU_COLORS[0]}, ${MU_COLORS[1]}, ${MU_COLORS[2]})`,
        }}
      >
        <div className="w-full max-w-3xl mx-auto flex flex-col items-center text-center space-y-10 page-in">
          <div className="space-y-3">
            <h1 className="text-4xl sm:text-6xl font-black text-white tracking-tight">
              Mr.{' '}
              <span className="bg-gradient-to-r from-amber-300 via-amber-400 to-orange-300 bg-clip-text text-transparent">
                Universe
              </span>
            </h1>
            <p className="text-sm sm:text-base text-white/75 max-w-xl mx-auto leading-relaxed">
              Choose a module to open its dedicated workspace.
            </p>
          </div>

          <section className="w-full grid grid-cols-1 sm:grid-cols-2 gap-5">
            {/* CloudMore: opens the streaming page */}
            <Link
              href="/cloudmo"
              className="rounded-2xl border p-7 flex flex-col items-center text-center gap-3 transition bg-black/25 border-white/10 backdrop-blur-sm text-slate-200 hover:border-amber-400 hover:-translate-y-1 hover:shadow-lg hover:shadow-amber-500/10"
            >
              <span className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center text-amber-400 text-xl">
                <FaFilm />
              </span>
              <span className="text-lg font-black text-white">CloudMore</span>
              <span className="text-xs text-white/65">
                Opens the standalone CloudMore movie streaming page.
              </span>
              <span className="text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-slate-950/70 border border-white/10 text-amber-300">
                Open Stream &rarr;
              </span>
            </Link>

            {/* Venetia: toggle for now */}
            <button
              type="button"
              onClick={() => setVenetiaSelected((v) => !v)}
              aria-pressed={venetiaSelected}
              className={`rounded-2xl border p-7 flex flex-col items-center text-center gap-3 transition cursor-pointer backdrop-blur-sm hover:-translate-y-1 ${
                venetiaSelected
                  ? 'bg-amber-500/15 border-amber-400 text-white shadow-lg shadow-amber-500/10'
                  : 'bg-black/25 border-white/10 text-slate-200 hover:border-amber-400/60'
              }`}
            >
              <span className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center text-amber-400 text-xl">
                <FaCloud />
              </span>
              <span className="text-lg font-black text-white">Venetia</span>
              <span className="text-xs text-white/65">
                Cloud engineering, market/FX alerts &amp; bot routing toggle.
              </span>
              <span
                className={`text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full border ${
                  venetiaSelected
                    ? 'bg-amber-400 text-slate-950 border-amber-300'
                    : 'bg-slate-950/70 border-white/10 text-slate-200'
                }`}
              >
                {venetiaSelected ? 'Selected' : 'Toggle'}
              </span>
            </button>
          </section>
        </div>
      </main>

      <SiteFooter name="Mr. Universe" background={MU_COLORS[2]} />
    </div>
  );
}