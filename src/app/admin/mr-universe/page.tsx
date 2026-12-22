'use client';

import { useState } from 'react';
import Link from 'next/link';
import CloudMoMovieManager from '@/components/admin/CloudMoMovieManager';
import VenetiaAdminManager from '@/components/admin/VenetiaAdminManager';

type AdminTab = 'overview' | 'cloudmo' | 'venetia';

export default function AdminMrUniversePage() {
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 p-4 sm:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <Link href="/admin" className="text-xs text-slate-400 hover:text-amber-400">
              &larr; Back to Admin Hub
            </Link>
            <h1 className="text-2xl sm:text-3xl font-black text-white mt-1">
              Mr. <span className="text-amber-400">Universe</span> Admin
            </h1>
          </div>

          <div className="flex flex-wrap gap-2">
            {(
              [
                ['overview', 'Mr. Universe'],
                ['cloudmo', 'CloudMo'],
                ['venetia', 'Venetia'],
              ] as const
            ).map(([tab, label]) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`px-4 py-2 rounded-xl text-xs font-extrabold border cursor-pointer transition ${
                  activeTab === tab
                    ? 'bg-amber-400 text-slate-950 border-amber-300'
                    : 'bg-slate-900 text-slate-200 border-slate-800 hover:border-amber-400/60'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </header>

        {activeTab === 'overview' && (
          <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => setActiveTab('cloudmo')}
              className="rounded-2xl bg-slate-900 border border-slate-800 hover:border-amber-400 p-6 text-left space-y-2 cursor-pointer"
            >
              <h2 className="text-lg font-black text-white">CloudMo Streaming</h2>
              <p className="text-xs text-slate-400">
                Manage movies, trailers, posters, and stream sources.
              </p>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('venetia')}
              className="rounded-2xl bg-slate-900 border border-slate-800 hover:border-amber-400 p-6 text-left space-y-2 cursor-pointer"
            >
              <h2 className="text-lg font-black text-white">Venetia Storefront</h2>
              <p className="text-xs text-slate-400">
                Manage apps, accounts, documents, writing tools, forex, and cloud listings.
              </p>
            </button>
          </section>
        )}

        {activeTab === 'cloudmo' && <CloudMoMovieManager />}
        {activeTab === 'venetia' && <VenetiaAdminManager />}
      </div>
    </main>
  );
}
