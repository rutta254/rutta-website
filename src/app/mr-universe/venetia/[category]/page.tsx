'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import {
  CATEGORY_LABELS,
  DEFAULT_VENETIA_LISTINGS,
  VENETIA_CATEGORIES,
  VENETIA_STORAGE_KEY,
  type VenetiaCategory,
  type VenetiaListing,
} from '@/lib/venetiaCatalog';

const PAGE_SIZE = 6;
const VENETIA_COLORS = ['#020617', '#1e1b4b', '#312e81'];

export default function VenetiaCategoryPage() {
  const params = useParams<{ category: string }>();
  const rawCategory = params?.category ?? 'apps';
  const category: VenetiaCategory = (VENETIA_CATEGORIES as readonly string[]).includes(rawCategory)
    ? (rawCategory as VenetiaCategory)
    : 'apps';

  const [listings, setListings] = useState<VenetiaListing[]>(DEFAULT_VENETIA_LISTINGS);
  const [page, setPage] = useState(1);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const res = await fetch(
          `/api/venetia/listings?category=${encodeURIComponent(category)}`,
          { cache: 'no-store' }
        );
        if (res.ok) {
          const data = await res.json();
          if (!cancelled && Array.isArray(data.listings) && data.listings.length > 0) {
            setListings(data.listings);
            return;
          }
        }
      } catch {
        // Fallback to localStorage below
      }

      try {
        const saved =
          window.localStorage.getItem(VENETIA_STORAGE_KEY) ??
          window.localStorage.getItem('venesia_listings_v1');
        if (saved && !cancelled) {
          const parsed = JSON.parse(saved) as VenetiaListing[];
          if (Array.isArray(parsed) && parsed.length > 0) {
            setListings(parsed);
          }
        }
      } catch {
        // Ignore storage read errors and keep defaults
      }
    }

    setPage(1);
    load();
    return () => {
      cancelled = true;
    };
  }, [category]);

  const categoryItems = useMemo(
    () => listings.filter((item) => item.category === category),
    [listings, category]
  );

  const totalPages = Math.max(1, Math.ceil(categoryItems.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visibleItems = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return categoryItems.slice(start, start + PAGE_SIZE);
  }, [categoryItems, safePage]);

  const meta = CATEGORY_LABELS[category];

  return (
    <div
      className="min-h-screen flex flex-col text-slate-100 overflow-x-hidden"
      style={{ backgroundColor: VENETIA_COLORS[0] }}
    >
      <SiteHeader
        initials="VN"
        nameFirst="Venetia"
        nameSecond={meta.title}
        accent="amber"
        backHref="/mr-universe/venetia"
        backLabel="All Toggles"
      />

      <main
        className="flex-1 px-4 sm:px-8 py-10"
        style={{
          background: `linear-gradient(to bottom, ${VENETIA_COLORS[0]}, ${VENETIA_COLORS[1]}, ${VENETIA_COLORS[2]})`,
        }}
      >
        <div className="max-w-6xl mx-auto space-y-8 page-in">
          <div className="text-center space-y-2">
            <p className="text-xs font-extrabold uppercase tracking-widest text-amber-300">
              {meta.badge}
            </p>
            <h1 className="text-3xl sm:text-5xl font-black text-white">{meta.title}</h1>
            <p className="text-sm text-white/75">
              Showing up to {PAGE_SIZE} items per page in a 3:4 card ratio.
            </p>
          </div>

          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {visibleItems.map((item) => (
              <Link
                key={item.id}
                href={`/mr-universe/venetia/${category}/${item.slug}`}
                className="aspect-[3/4] rounded-2xl bg-black/35 border border-white/15 hover:border-amber-400 p-5 flex flex-col justify-between transition"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    {item.imageUrl ? (
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        className="w-12 h-12 rounded-xl object-cover border border-white/15 shrink-0"
                      />
                    ) : (
                      <span
                        className="w-12 h-12 rounded-xl bg-amber-400/15 border border-amber-400/30 flex items-center justify-center text-3xl shrink-0"
                        aria-hidden="true"
                      >
                        {item.logo}
                      </span>
                    )}
                    <span className="text-xs font-extrabold px-3 py-1 rounded-full bg-amber-400/15 text-amber-300 border border-amber-400/30 shrink-0">
                      KES {item.priceKes.toLocaleString()}
                    </span>
                  </div>
                  <h2 className="text-xl font-black text-white">{item.name}</h2>
                  <p className="text-xs text-white/75 leading-relaxed">{item.shortDesc}</p>
                </div>

                <div className="space-y-3 pt-3 border-t border-white/10">
                  <div className="flex flex-wrap gap-1.5">
                    {item.platforms.slice(0, 3).map((platform) => (
                      <span
                        key={platform}
                        className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-950/70 border border-white/10 text-white/80"
                      >
                        {platform}
                      </span>
                    ))}
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-white/60">{item.billing}</span>
                    <span className="font-bold text-amber-300">Open &amp; Chat &rarr;</span>
                  </div>
                </div>
              </Link>
            ))}
          </section>

          {totalPages > 1 && (
            <nav aria-label="Pagination" className="flex items-center justify-center gap-2">
              <button
                type="button"
                disabled={safePage <= 1}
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
          )}
        </div>
      </main>

      <SiteFooter name={`Venetia ${meta.title}`} background={VENETIA_COLORS[2]} />
    </div>
  );
}
