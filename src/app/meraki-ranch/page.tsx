'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

type MerakiItem = {
  slug: string;
  section: string;
  title: string;
  tagline: string;
  imageUrl: string | null;
  unitLabel: string;
  priceKes: number;
  inStock: boolean;
};

const FALLBACK_CATEGORIES: MerakiItem[] = [
  {
    slug: 'bananas',
    section: 'category',
    title: 'Bananas',
    tagline: 'Highland bunches, harvest story & bulk orders',
    imageUrl: null,
    unitLabel: 'bunch',
    priceKes: 350,
    inStock: true,
  },
  {
    slug: 'livestock',
    section: 'category',
    title: 'Livestock',
    tagline: 'Breeding stock, herd updates & inquiries',
    imageUrl: null,
    unitLabel: 'head',
    priceKes: 0,
    inStock: true,
  },
  {
    slug: 'produce',
    section: 'category',
    title: 'Farm Produce',
    tagline: 'Seasonal crops packed fresh from the ranch',
    imageUrl: null,
    unitLabel: 'crate',
    priceKes: 0,
    inStock: true,
  },
];

const FALLBACK_UTILITIES: MerakiItem[] = [
  {
    slug: 'solar-irrigation',
    section: 'utility',
    title: 'Solar Pump',
    tagline: 'Off-grid water lift',
    imageUrl: null,
    unitLabel: 'unit',
    priceKes: 0,
    inStock: true,
  },
  {
    slug: 'water-storage',
    section: 'utility',
    title: 'Water Tanks',
    tagline: 'Rain & borehole reserve',
    imageUrl: null,
    unitLabel: 'tank',
    priceKes: 0,
    inStock: true,
  },
  {
    slug: 'compost-bio',
    section: 'utility',
    title: 'Bio-Compost',
    tagline: 'Organic soil input',
    imageUrl: null,
    unitLabel: 'bag',
    priceKes: 0,
    inStock: true,
  },
  {
    slug: 'cold-chain',
    section: 'utility',
    title: 'Cold Crate',
    tagline: 'Post-harvest cooling',
    imageUrl: null,
    unitLabel: 'crate',
    priceKes: 0,
    inStock: true,
  },
];

function mergeItems(dbItems: MerakiItem[], section: 'category' | 'utility', fallbacks: MerakiItem[]) {
  const bySlug = new Map<string, MerakiItem>();
  for (const fb of fallbacks) bySlug.set(fb.slug, fb);
  for (const item of dbItems) {
    if (item.section === section) bySlug.set(item.slug, item);
  }
  return Array.from(bySlug.values());
}

export default function MerakiRanchClientPage() {
  const [items, setItems] = useState<MerakiItem[]>([]);

  useEffect(() => {
    fetch('/api/meraki/items')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.items) setItems(d.items);
      })
      .catch(() => {});
  }, []);

  const categories = mergeItems(items, 'category', FALLBACK_CATEGORIES);
  const utilities = mergeItems(items, 'utility', FALLBACK_UTILITIES);

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 px-4 py-8 sm:px-8">
      <div className="max-w-6xl mx-auto space-y-10">
        <header className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-800 pb-5">
          <div>
            <Link href="/hub" className="text-xs text-emerald-400 hover:underline">
              &larr; Back to Rutta Group Hub
            </Link>
            <h1 className="text-3xl sm:text-4xl font-black text-white mt-1">
              Meraki <span className="text-emerald-400">Ranch</span>
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Tap a category or circular utility toggle to read the story, order, or chat with us.
            </p>
          </div>
          <Link
            href="/admin/meraki-ranch"
            className="px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 hover:border-emerald-400 text-xs font-bold text-emerald-300"
          >
            Admin Console
          </Link>
        </header>

        {/* Section 1: Ranch Categories */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-emerald-400">
              Section 1 &mdash; Ranch Categories
            </h2>
            <span className="text-xs text-slate-400">{categories.length} active</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {categories.map((cat) => (
              <Link
                key={cat.slug}
                href={`/meraki-ranch/${cat.slug}`}
                className="group rounded-2xl bg-slate-900 border border-slate-800 hover:border-emerald-400 overflow-hidden transition flex flex-col"
              >
                <div className="h-40 bg-slate-950 relative overflow-hidden flex items-center justify-center">
                  {cat.imageUrl ? (
                    <img
                      src={cat.imageUrl}
                      alt={cat.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                    />
                  ) : (
                    <span className="text-3xl font-black text-emerald-500/40">
                      {cat.title.slice(0, 2).toUpperCase()}
                    </span>
                  )}
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between gap-2">
                  <div>
                    <h3 className="text-lg font-extrabold text-white group-hover:text-emerald-300 transition">
                      {cat.title}
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">{cat.tagline}</p>
                  </div>
                  <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-800/80">
                    <span className="text-emerald-400 font-bold">
                      {cat.priceKes > 0 ? `KES ${cat.priceKes}/${cat.unitLabel}` : 'Open Story & Chat'}
                    </span>
                    <span className="text-slate-300 font-bold">Explore &rarr;</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Section 2: Circular Utilities */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-teal-300">
              Section 2 &mdash; Circular Utilities
            </h2>
            <span className="text-xs text-slate-400">Tap toggle to inspect</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-5">
            {utilities.map((util) => (
              <Link
                key={util.slug}
                href={`/meraki-ranch/${util.slug}`}
                className="group rounded-2xl bg-slate-900/80 border border-slate-800 hover:border-teal-400 p-4 flex flex-col items-center text-center gap-3 transition"
              >
                <div className="w-24 h-24 rounded-full border-2 border-emerald-400/50 group-hover:border-teal-300 bg-slate-950 overflow-hidden flex items-center justify-center transition">
                  {util.imageUrl ? (
                    <img
                      src={util.imageUrl}
                      alt={util.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-xs font-black text-emerald-300">
                      {util.title.split(' ')[0]}
                    </span>
                  )}
                </div>

                <div>
                  <p className="text-sm font-extrabold text-white">{util.title}</p>
                  <p className="text-[11px] text-slate-400">{util.tagline}</p>
                </div>

                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold border ${
                    util.inStock
                      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                      : 'bg-slate-800 text-slate-400 border-slate-700'
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      util.inStock ? 'bg-emerald-400' : 'bg-slate-500'
                    }`}
                  />
                  {util.inStock ? 'Toggle ON' : 'Standby'}
                </span>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}