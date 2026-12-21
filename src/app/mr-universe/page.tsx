'use client';

import { useState } from 'react';
import Link from 'next/link';
import { FaArrowLeft, FaCloud, FaFilm, FaRobot } from 'react-icons/fa6';

type ActiveToggle = 'cloudmore' | 'venetia';

export default function MrUniverseClientPage() {
  const [activeToggle, setActiveToggle] = useState<ActiveToggle>('cloudmore');
  const [webhookChannel, setWebhookChannel] = useState<'telegram' | 'discord'>('telegram');

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 px-4 py-8 sm:px-8">
      <div className="max-w-6xl mx-auto space-y-8">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-5">
          <div>
            <Link
              href="/hub"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-400 hover:underline"
            >
              <FaArrowLeft /> Back to Hub
            </Link>
            <h1 className="text-3xl sm:text-4xl font-black text-white mt-1">
              Mr. <span className="text-amber-400">Universe</span>
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Switch between CloudMore media streaming and Venetia cloud-engineering workflows.
            </p>
          </div>
        </header>

        {/* Two Client Toggles */}
        <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <button
            type="button"
            onClick={() => setActiveToggle('cloudmore')}
            className={`rounded-2xl border p-5 text-left transition cursor-pointer ${
              activeToggle === 'cloudmore'
                ? 'bg-amber-500/15 border-amber-400 text-white'
                : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-base font-black">
                <FaFilm className="text-amber-400" /> CloudMore
              </span>
              <span className="text-[11px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-slate-950 border border-slate-700">
                {activeToggle === 'cloudmore' ? 'Active' : 'Toggle'}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-2">
              Movie catalog, watch progress, bookmarks, and streaming links.
            </p>
          </button>

          <button
            type="button"
            onClick={() => setActiveToggle('venetia')}
            className={`rounded-2xl border p-5 text-left transition cursor-pointer ${
              activeToggle === 'venetia'
                ? 'bg-amber-500/15 border-amber-400 text-white'
                : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-base font-black">
                <FaCloud className="text-amber-400" /> Venetia
              </span>
              <span className="text-[11px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-slate-950 border border-slate-700">
                {activeToggle === 'venetia' ? 'Active' : 'Toggle'}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-2">
              Cloud engineering pipelines, market/FX feeds, and Telegram/Discord bots.
            </p>
          </button>
        </section>

        {/* Active Toggle Panel */}
        {activeToggle === 'cloudmore' ? (
          <section className="rounded-2xl bg-slate-900 border border-slate-800 p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-black text-white">CloudMore Streaming Desk</h2>
                <p className="text-xs text-slate-400">
                  Browse movies, resume playback, and manage saved titles.
                </p>
              </div>
              <Link
                href="/cloudmore"
                className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold"
              >
                Open Full Storefront &amp; Catalog &rarr;
              </Link>
            </div>
          </section>
        ) : (
          <section className="rounded-2xl bg-slate-900 border border-slate-800 p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-black text-white">
                  Venetia &mdash; Cloud Engineering &amp; FX Alerts
                </h2>
                <p className="text-xs text-slate-400">
                  Configure non-sensitive automation targets, FX rate monitors, and bot routing.
                </p>
              </div>
              <div className="flex gap-2">
                {(['telegram', 'discord'] as const).map((ch) => (
                  <button
                    key={ch}
                    type="button"
                    onClick={() => setWebhookChannel(ch)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                      webhookChannel === ch
                        ? 'bg-amber-400 text-slate-950 border-amber-300'
                        : 'bg-slate-950 text-slate-300 border-slate-800'
                    }`}
                  >
                    {ch === 'telegram' ? 'Telegram Bot' : 'Discord Webhook'}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="rounded-xl bg-slate-950 border border-slate-800 p-4 space-y-1.5">
                <p className="font-extrabold text-amber-400 flex items-center gap-1.5">
                  <FaCloud /> Compute &amp; Storage
                </p>
                <p className="text-slate-300">
                  Serverless API routes, queued jobs, and Postgres/object storage health checks.
                </p>
              </div>
              <div className="rounded-xl bg-slate-950 border border-slate-800 p-4 space-y-1.5">
                <p className="font-extrabold text-amber-400 flex items-center gap-1.5">
                  <FaRobot /> {webhookChannel === 'telegram' ? 'Telegram' : 'Discord'} Dispatch
                </p>
                <p className="text-slate-300">
                  Send signed market/FX notifications and deployment status alerts to{' '}
                  {webhookChannel}.
                </p>
              </div>
              <div className="rounded-xl bg-slate-950 border border-slate-800 p-4 space-y-1.5">
                <p className="font-extrabold text-amber-400">Observability</p>
                <p className="text-slate-300">
                  Rate limits, webhook retry logs, and environment secret rotation status.
                </p>
              </div>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
