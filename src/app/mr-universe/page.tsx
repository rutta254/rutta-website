'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import CloudMoStreamer from '@/components/CloudMoStreamer';

export default function MrUniversePage() {
  const [activeTab, setActiveTab] = useState<'cloud-overview' | 'cloudmo'>('cloudmo');

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 p-4 sm:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header & CloudMo Toggle */}
        <header className="rounded-2xl bg-slate-900 border border-slate-800 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <Link href="/hub" className="text-xs text-slate-400 hover:text-amber-400 transition">
              &larr; Back to Rutta Group Hub
            </Link>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              Mr. Universe <span className="text-amber-400">Cloud</span>
            </h1>
            <p className="text-xs text-slate-400">
              Cloud computing services &amp; CloudMo streaming platform by Rutta Group
            </p>
          </div>

          <div className="flex items-center gap-2 bg-slate-950 p-1.5 rounded-xl border border-slate-800 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('cloud-overview')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                activeTab === 'cloud-overview'
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Cloud Overview
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('cloudmo')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                activeTab === 'cloudmo'
                  ? 'bg-amber-400 text-slate-950'
                  : 'text-slate-400 hover:text-amber-300'
              }`}
            >
              CloudMo Streamer
            </button>
          </div>
        </header>

        {activeTab === 'cloudmo' ? (
          <Suspense fallback={<div className="text-xs text-slate-400">Loading CloudMo Streamer...</div>}>
            <CloudMoStreamer />
          </Suspense>
        ) : (
          <section className="rounded-2xl bg-slate-900 border border-slate-800 p-6 space-y-3">
            <h2 className="text-lg font-extrabold text-amber-400">Mr. Universe Cloud Computing</h2>
            <p className="text-sm text-slate-300 max-w-2xl">
              Rutta Group&apos;s cloud infrastructure and media delivery hub. Switch to the{' '}
              <strong className="text-white">CloudMo Streamer</strong> toggle above to browse, watch,
              bookmark, and resume movies hosted via TeraBox.
            </p>
          </section>
        )}
      </div>
    </main>
  );
}