'use client';

import { useState } from 'react';
import Link from 'next/link';
import { FaCloud, FaFilm, FaArrowLeft } from 'react-icons/fa6';
import CloudMoMovieManager from '@/components/admin/CloudMoMovieManager';
import VenetiaAdminManager from '@/components/admin/VenetiaAdminManager';

type AdminMode = 'picker' | 'cloudmo' | 'venetia';

export default function AdminMrUniversePage() {
  const [mode, setMode] = useState<AdminMode>('picker');

  return (
    <main className="min-h-dvh bg-slate-950 text-slate-100 flex flex-col px-4 sm:px-8 py-6">
      {mode === 'picker' ? (
        <div className="flex-1 flex flex-col items-center justify-center">
          <div className="w-full max-w-2xl mx-auto flex flex-col items-center text-center space-y-8">
            <div className="space-y-2">
              <Link
                href="/admin"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-400 hover:underline"
              >
                <FaArrowLeft /> Admin Hub
              </Link>
              <h1 className="text-4xl sm:text-5xl font-black text-white tracking-tight">
                Mr. <span className="text-amber-400">Universe</span>
              </h1>
            </div>

            <section className="w-full grid grid-cols-1 sm:grid-cols-2 gap-5">
              <button
                type="button"
                onClick={() => setMode('cloudmo')}
                className="rounded-2xl border border-white/15 bg-slate-900/80 hover:border-amber-400 p-8 flex flex-col items-center text-center gap-3 transition cursor-pointer"
              >
                <span className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center text-amber-400 text-xl">
                  <FaFilm />
                </span>
                <span className="text-xl font-black text-white">CloudMo</span>
              </button>

              <button
                type="button"
                onClick={() => setMode('venetia')}
                className="rounded-2xl border border-white/15 bg-slate-900/80 hover:border-amber-400 p-8 flex flex-col items-center text-center gap-3 transition cursor-pointer"
              >
                <span className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center text-amber-400 text-xl">
                  <FaCloud />
                </span>
                <span className="text-xl font-black text-white">Venetia</span>
              </button>
            </section>
          </div>
        </div>
      ) : (
        <div className="w-full max-w-6xl mx-auto space-y-6">
          <header className="flex items-center justify-between gap-4 border-b border-slate-800 pb-4">
            <button
              type="button"
              onClick={() => setMode('picker')}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-400 hover:underline cursor-pointer"
            >
              <FaArrowLeft /> Mr. Universe Toggles
            </button>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setMode('cloudmo')}
                className={`px-4 py-1.5 rounded-xl text-xs font-extrabold border cursor-pointer ${
                  mode === 'cloudmo'
                    ? 'bg-amber-400 text-slate-950 border-amber-300'
                    : 'bg-slate-900 text-slate-200 border-slate-800'
                }`}
              >
                CloudMo
              </button>
              <button
                type="button"
                onClick={() => setMode('venetia')}
                className={`px-4 py-1.5 rounded-xl text-xs font-extrabold border cursor-pointer ${
                  mode === 'venetia'
                    ? 'bg-amber-400 text-slate-950 border-amber-300'
                    : 'bg-slate-900 text-slate-200 border-slate-800'
                }`}
              >
                Venetia
              </button>
            </div>
          </header>

          {mode === 'cloudmo' ? <CloudMoMovieManager /> : <VenetiaAdminManager />}
        </div>
      )}
    </main>
  );
}
