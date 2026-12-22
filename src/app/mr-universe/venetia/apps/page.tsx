'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import { VENETIA_APPS } from '@/lib/venetiaApps';

const PAGE_SIZE = 4;
const VENETIA_COLORS = ['#020617', '#1e1b4b', '#312e81'];

export default function VenetiaAppsPage() {
  const [page, setPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(VENETIA_APPS.length / PAGE_SIZE));

  const currentApps = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return VENETIA_APPS.slice(start, start + PAGE_SIZE);
  }, [page]);

  return (
    <div
      className="min-h-screen flex flex-col text-slate-100 overflow-x-hidden"
      style={{ backgroundColor: VENETIA_COLORS[0] }}
    >
      <SiteHeader
        initials="VA"
        nameFirst="Venesia"
        nameSecond="Apps"
        accent="amber"
        backHref="/mr-universe/venetia"
        backLabel="Venesia Cloud"
      />

      <main
        className="flex-1 px-4 sm:px-8 py-10"
        style={{
          background: `linear-gradient(to bottom, ${VENETIA_COLORS[0]}, ${VENETIA_COLORS[1]}, ${VENETIA_COLORS[2]})`,
        }}
      >
        <div className="max-w-5xl mx-auto space-y-8 page-in">
          <div className="text-center space-y-2">
            <h1 className="text-3xl sm:text-5xl font-black text-white">
              Premium <span className="text-amber-400">Apps</span>
            </h1>
            <p className="text-sm text-white/75">
              Click any app to view supported platforms, installation steps, and pricing.
            </p>
          </div>

          <section className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {currentApps.map((app) => (
              <Link
                key={app.slug}
                href={`/mr-universe/venetia/apps/${app.slug}`}
                className="rounded-2xl bg-black/30 border border-white/15 hover:border-amber-400 p-6 flex flex-col justify-between gap-4 transition"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-3xl" aria-hidden="true">
                      {app.logo}
                    </span>
                    <span className="text-xs font-extrabold px-3 py-1 rounded-full bg-amber-400/15 text-amber-300 border border-amber-400/30">
                      KES {app.priceKes.toLocaleString()}
                    </span>
                  </div>
                  <h2 className="text-xl font-black text-white">{app.name}</h2>
                  <p className="text-xs text-white/75 leading-relaxed">{app.shortDesc}</p>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-white/10 text-xs">
                  <span className="text-white/60">{app.billing}</span>
                  <span className="font-bold text-amber-300">Details &amp; Install &rarr;</span>
                </div>
              </Link>
            ))}
          </section>

          <nav
            aria-label="Pagination"
            className="flex items-center justify-center gap-2 pt-2"
          >
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-4 py-2 rounded-xl bg-black/30 border border-white/15 text-xs font-bold disabled:opacity-40 cursor-pointer"
            >
              Prev
            </button>
            {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => setPage(num)}
                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold border cursor-pointer ${
                  page === num
                    ? 'bg-amber-400 text-slate-950 border-amber-300'
                    : 'bg-black/30 text-white border-white/15'
                }`}
              >
                Page {num}
              </button>
            ))}
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="px-4 py-2 rounded-xl bg-black/30 border border-white/15 text-xs font-bold disabled:opacity-40 cursor-pointer"
            >
              Next
            </button>
          </nav>
        </div>
      </main>

      <SiteFooter name="Venesia Apps" background={VENETIA_COLORS[2]} />
    </div>
  );
}