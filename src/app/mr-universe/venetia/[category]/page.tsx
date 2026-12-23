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
        // Keep defaults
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
      className="min-h-dvh lg:h-dvh flex flex-col text-slate-100 overflow-x-hidden lg:overflow-hidden"
      style={{ backgroundColor: VENETIA_COLORS[0] }}
    >
      <SiteHeader
        initials="VN"
        nameFirst="Venetia"
        nameSecond={meta.title}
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
              Venetia <span className="text-amber-400">{meta.title}</span>
            </h1>
            <p className="text-[11px] text-white/65">{meta.badge}</p>
          </div>

          <section className="flex-1 min-h-0 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 lg:grid-rows-2 gap-3">
            {visibleItems.map((item) => (
              <Link
                key={item.id}
                href={`/mr-universe/venetia/${category}/${item.slug}`}
                className="rounded-xl bg-black/35 border border-white/15 hover:border-amber-400 p-4 flex flex-col justify-between transition min-h-0"
              >
                <div className="flex items-start justify-between gap-2 min-h-0">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {item.imageUrl ? (
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        className="w-10 h-10 rounded-lg object-cover border border-white/15 shrink-0"
                      />
                    ) : (
                      <span
                        className="w-10 h-10 rounded-lg bg-amber-400/15 border border-amber-400/30 flex items-center justify-center text-xl shrink-0"
                        aria-hidden="true"
                      >
                        {item.logo}
                      </span>
                    )}
                    <div className="min-w-0">
                      <h2 className="text-sm font-black text-white truncate">{item.name}</h2>
                      <p className="text-[11px] text-white/70 truncate">{item.shortDesc}</p>
                    </div>
                  </div>
                  <span className="text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-amber-400/15 text-amber-300 border border-amber-400/30 shrink-0">
                    KES {item.priceKes.toLocaleString()}
                  </span>
                </div>

                <div className="flex flex-wrap gap-1 py-1 min-h-0 overflow-hidden">
                  {item.platforms.slice(0, 3).map((platform) => (
                    <span
                      key={platform}
                      className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-950/70 border border-white/10 text-white/75"
                    >
                      {platform}
                    </span>
                  ))}
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-white/10 text-[11px] shrink-0">
                  <span className="text-white/60 truncate">{item.billing}</span>
                  <span className="font-extrabold text-amber-300">Open &amp; Chat &rarr;</span>
                </div>
              </Link>
            ))}
          </section>

          <nav aria-label="Pagination" className="flex items-center justify-center gap-1.5 shrink-0">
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

      <SiteFooter name="Venetia Cloud" background={VENETIA_COLORS[2]} />
    </div>
  );
}
