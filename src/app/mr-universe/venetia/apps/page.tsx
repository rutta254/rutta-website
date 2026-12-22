'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import {
  DEFAULT_VENETIA_LISTINGS,
  VENETIA_STORAGE_KEY,
  type VenetiaListing,
} from '@/lib/venetiaCatalog';

const PAGE_SIZE = 6;
const VENETIA_COLORS = ['#020617', '#1e1b4b', '#312e81'];

export default function VenetiaAppsPage() {
  const [listings, setListings] = useState<VenetiaListing[]>(DEFAULT_VENETIA_LISTINGS);
  const [page, setPage] = useState(1);
  const [modeById, setModeById] = useState<Record<string, 'install' | 'purchase'>>({});

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(VENETIA_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as VenetiaListing[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          setListings(parsed);
        }
      }
    } catch {
      // Keep default listings
    }
  }, []);

  const apps = useMemo(
    () => listings.filter((item) => item.category === 'apps'),
    [listings]
  );

  const totalPages = Math.max(1, Math.ceil(apps.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageApps = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return apps.slice(start, start + PAGE_SIZE);
  }, [apps, safePage]);

  const setCardMode = (id: string, mode: 'install' | 'purchase') => {
    setModeById((prev) => ({ ...prev, [id]: mode }));
  };

  return (
    <div
      className="min-h-screen flex flex-col text-slate-100 overflow-x-hidden"
      style={{ backgroundColor: VENETIA_COLORS[0] }}
    >
      <SiteHeader
        initials="VN"
        nameFirst="Venetia"
        nameSecond="Apps"
        accent="amber"
        backHref="/mr-universe/venetia"
        backLabel="Venetia"
      />

      <main
        className="flex-1 px-4 sm:px-8 py-10"
        style={{
          background: `linear-gradient(to bottom, ${VENETIA_COLORS[0]}, ${VENETIA_COLORS[1]}, ${VENETIA_COLORS[2]})`,
        }}
      >
        <div className="max-w-6xl mx-auto space-y-8 page-in">
          <div className="text-center space-y-2">
            <h1 className="text-3xl sm:text-5xl font-black text-white">
              Venetia <span className="text-amber-400">Premium Apps</span>
            </h1>
            <p className="text-sm text-white/75">
              Page {safePage} of {totalPages} &bull; Up to {PAGE_SIZE} apps per page (3:4 ratio).
            </p>
          </div>

          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {pageApps.map((app) => {
              const mode = modeById[app.id] ?? 'purchase';
              return (
                <article
                  key={app.id}
                  className="aspect-[3/4] rounded-2xl bg-black/35 border border-white/15 hover:border-amber-400 p-5 flex flex-col justify-between transition"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <Link
                        href={`/mr-universe/venetia/apps/${app.slug}`}
                        className="flex items-center gap-3 min-w-0"
                      >
                        {app.imageUrl ? (
                          <img
                            src={app.imageUrl}
                            alt={app.name}
                            className="w-12 h-12 rounded-xl object-cover border border-white/15 shrink-0"
                          />
                        ) : (
                          <span className="w-12 h-12 rounded-xl bg-amber-400/15 border border-amber-400/30 flex items-center justify-center text-2xl shrink-0">
                            {app.logo}
                          </span>
                        )}
                        <div className="min-w-0">
                          <h2 className="text-base font-black text-white truncate">{app.name}</h2>
                          <p className="text-[11px] text-white/60">{app.billing}</p>
                        </div>
                      </Link>
                      <span className="text-xs font-extrabold px-2.5 py-1 rounded-full bg-amber-400/15 text-amber-300 border border-amber-400/30 shrink-0">
                        KES {app.priceKes.toLocaleString()}
                      </span>
                    </div>

                    <p className="text-xs text-white/80 leading-relaxed">{app.shortDesc}</p>
                    <p className="text-[11px] text-white/60 line-clamp-3">{app.description}</p>
                  </div>

                  <div className="space-y-3 pt-3 border-t border-white/10">
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => setCardMode(app.id, 'install')}
                        className={`py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer ${
                          mode === 'install'
                            ? 'bg-sky-400 text-slate-950 border-sky-300'
                            : 'bg-slate-950/70 text-white/80 border-white/10'
                        }`}
                      >
                        Install Guide
                      </button>
                      <button
                        type="button"
                        onClick={() => setCardMode(app.id, 'purchase')}
                        className={`py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer ${
                          mode === 'purchase'
                            ? 'bg-amber-400 text-slate-950 border-amber-300'
                            : 'bg-slate-950/70 text-white/80 border-white/10'
                        }`}
                      >
                        Purchase
                      </button>
                    </div>

                    <Link
                      href={`/mr-universe/venetia/apps/${app.slug}?mode=${mode}`}
                      className="block w-full text-center rounded-xl bg-white/10 hover:bg-amber-400 hover:text-slate-950 py-2 text-xs font-extrabold transition"
                    >
                      {mode === 'install'
                        ? 'View Platforms & Install →'
                        : 'Select Delivery & Checkout →'}
                    </Link>
                  </div>
                </article>
              );
            })}
          </section>

          <nav aria-label="Pagination" className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-4 py-2 rounded-xl bg-black/30 border border-white/15 text-xs font-bold disabled:opacity-40 cursor-pointer"
            >
              Previous
            </button>
            {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => setPage(num)}
                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold border cursor-pointer ${
                  safePage === num
                    ? 'bg-amber-400 text-slate-950 border-amber-300'
                    : 'bg-black/30 text-white border-white/15'
                }`}
              >
                Page {num}
              </button>
            ))}
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="px-4 py-2 rounded-xl bg-black/30 border border-white/15 text-xs font-bold disabled:opacity-40 cursor-pointer"
            >
              Next
            </button>
          </nav>
        </div>
      </main>

      <SiteFooter name="Venetia Apps" background={VENETIA_COLORS[2]} />
    </div>
  );
}
