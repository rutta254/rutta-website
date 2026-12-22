'use client';

import { Suspense } from 'react';
import { FaFilm } from 'react-icons/fa6';
import CloudMoStreamer from './CloudMoStreamer';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';

// Same colours as the Mr. Universe page, so moving between them feels continuous.
const MU_COLORS = ['#020617', '#2a1604', '#451a03'];

export default function CloudMoPage() {
  return (
    <div
      className="min-h-screen flex flex-col text-slate-100 overflow-x-hidden"
      style={{ backgroundColor: MU_COLORS[0] }}
    >
      <SiteHeader
        initials="CM"
        nameFirst="CloudMore"
        nameSecond="Stream"
        accent="amber"
        backHref="/mr-universe"
        backLabel="Back to Mr. Universe"
      />

      <main
        className="flex-1 px-4 sm:px-8 py-10"
        style={{
          background: `linear-gradient(to bottom, ${MU_COLORS[0]}, ${MU_COLORS[1]}, ${MU_COLORS[2]})`,
        }}
      >
        <div className="max-w-6xl mx-auto space-y-8 page-in">
          <div className="flex flex-col items-center text-center space-y-2">
            <h1 className="text-3xl sm:text-5xl font-black text-white flex items-center gap-2.5">
              <FaFilm className="text-amber-400" /> CloudMore{' '}
              <span className="bg-gradient-to-r from-amber-300 via-amber-400 to-orange-300 bg-clip-text text-transparent">
                Stream
              </span>
            </h1>
            <p className="text-sm sm:text-base text-white/70">
              Movie streaming desk - separate from CloudMore Collections apparel.
            </p>
          </div>

          <Suspense
            fallback={
              <div className="rounded-2xl bg-black/25 border border-white/10 p-10 text-center text-sm text-white/60">
                Loading CloudMo player...
              </div>
            }
          >
            <CloudMoStreamer />
          </Suspense>
        </div>
      </main>

      <SiteFooter name="CloudMore Stream" background={MU_COLORS[2]} />
    </div>
  );
}