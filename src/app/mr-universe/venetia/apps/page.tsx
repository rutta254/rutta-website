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

  return (
    <div
      className="min-h-dvh lg:h-dvh flex flex-col text-slate-100 overflow-x-hidden lg:overflow-hidden"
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
        className="flex-1 min-h-0 flex flex-col justify-between px-4 sm:px-6 py-3"
        style={{
          background: `linear-gradient(to bottom, ${VENETIA_COLORS[0]}, ${VENETIA_COLORS[1]}, ${VENETIA_COLORS[2]})`,
        }}
      >
        <div className="w-full max-w-6xl mx-auto flex-1 min-h-0 flex flex-col gap-2.5">
          <div className="text-center shrink-0">
            <h1 className="text-xl sm:text-2xl font-black text-white leading-tight">
              Venetia <span className="text-amber-400">Premium Apps</span>
            </h1>
          </div>

          <section className="flex-1 min-h-0 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 lg:grid-rows-2 gap-3">
            {pageApps.map((app) => (
              <Link
                key={app.id}
                href={`/mr-universe/venetia/apps/${app.slug}`}
                className="rounded-xl bg-black/35 border border-white/15 hover:border-amber-400 p-4 flex flex-col justify-between transition min-h-0"
              >
                <div className="flex items-start justify-between gap-2 min-h-0">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {app.imageUrl ? (
                      <img
                        src={app.imageUrl}
                        alt={app.name}
                        className="w-10 h-10 rounded-lg object-cover border border-white/15 shrink-0"
                      />
                    ) : (
                      <span className="w-10 h-10 rounded-lg bg-amber-400/15 border border-amber-400/30 flex items-center justify-center text-xl shrink-0">
                        {app.logo}
                      </span>
                    )}
                    <div className="min-w-0">
                      <h2 className="text-sm font-black text-white truncate">{app.name}</h2>
                      <p className="text-[11px] text-white/70 truncate">{app.shortDesc}</p>
                    </div>
                  </div>
                  <span className="text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-amber-400/15 text-amber-300 border border-amber-400/30 shrink-0">
                    KES {app.priceKes.toLocaleString()}
                  </span>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-white/10 text-[11px] shrink-0">
                  <span className="text-white/60 truncate">{app.billing}</span>
                  <span className="font-extrabold text-amber-300">Open App &rarr;</span>
                </div>
              </Link>
            ))}
          </section>

          <nav
            aria-label="Pagination"
            className="flex items-center justify-center gap-1.5 shrink-0"
          >
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1 rounded-lg bg-black/30 border border-white/15 text-[11px] font-bold disabled:opacity-40 cursor-pointer"
            >
              Prev
            </button>
            {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => setPage(num)}
                className={`px-3 py-1 rounded-lg text-[11px] font-extrabold border cursor-pointer ${
                  safePage === num
                    ? 'bg-amber-400 text-slate-950 border-amber-300'
                    : 'bg-black/30 text-white border-white/15'
                }`}
              >
                {num}
              </button>
            ))}
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="px-3 py-1 rounded-lg bg-black/30 border border-white/15 text-[11px] font-bold disabled:opacity-40 cursor-pointer"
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
