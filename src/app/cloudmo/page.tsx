'use client';

import { Suspense } from 'react';
import Link from 'next/link';
import { FaArrowLeft, FaFilm } from 'react-icons/fa6';
import CloudMoStreamer from './CloudMoStreamer';

export default function CloudMoPage() {
  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 px-4 py-9 sm:px-8">
      <div className="max-w-6xl mx-auto space-y-8">
        <header className="flex flex-col items-center text-center space-y-2 border-b border-slate-800 pb-6">
          <Link
            href="/mr-universe"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-400 hover:underline"
          >
            <FaArrowLeft /> Back to Mr. Universe
          </Link>
          <h1 className="text-3xl sm:text-4xl font-black text-white flex items-center gap-2.5">
            <FaFilm className="text-amber-400" /> CloudMore{' '}
            <span className="text-amber-400">Stream</span>
          </h1>
          <p className="text-sm text-slate-400">
            Movie streaming desk - separate from CloudMore Collections apparel.
          </p>
        </header>

        <Suspense
          fallback={
            <div className="rounded-2xl bg-slate-900 border border-slate-800 p-10 text-center text-sm text-slate-400">
              Loading CloudMo player...
            </div>
          }
        >
          <CloudMoStreamer />
        </Suspense>
      </div>
    </main>
  );
}
