'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { FaArrowLeft } from 'react-icons/fa6';
import MerakiAboutSection from '../(client)/meraki-ranch/MerakiAboutSection';
import MerakiOfferingsSection from '../(client)/meraki-ranch/MerakiOfferingsSection';
import MerakiInvestorsSection from '../(client)/meraki-ranch/MerakiInvestorsSection';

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

function mergeItems(
  dbItems: MerakiItem[],
  section: 'category' | 'utility',
  fallbacks: MerakiItem[]
) {
  const bySlug = new Map<string, MerakiItem>();
  for (const fb of fallbacks) bySlug.set(fb.slug, fb);
  for (const item of dbItems) {
    if (item.section === section) bySlug.set(item.slug, item);
  }
  return Array.from(bySlug.values());
}

export default function MerakiRanchPage() {
  const [scrollY, setScrollY] = useState(0);
  const [activeSection, setActiveSection] = useState<
    'about' | 'offerings' | 'investors' | 'catalog'
  >('about');
  const [items, setItems] = useState<MerakiItem[]>([]);

  useEffect(() => {
    const onScroll = () => setScrollY(window.scrollY || 0);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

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

  // Subtle rotation/motion tied to scroll position for Sections 2 & 3
  const sec2RotateDeg = Math.max(-2.5, Math.min(0, -2.5 + scrollY / 180));
  const sec3RotateDeg = Math.max(0, Math.min(2.5, 2.5 - Math.max(0, scrollY - 450) / 220));

  const jumpToSection = (id: 'about' | 'offerings' | 'investors' | 'catalog') => {
    setActiveSection(id);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 px-4 py-7 sm:px-8">
      <div className="max-w-6xl mx-auto space-y-10">
        {/* Top Bar & Section Switcher (No Admin Button on Client View) */}
        <header className="sticky top-3 z-30 rounded-2xl bg-slate-900/90 backdrop-blur border border-slate-800 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/hub"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-xs font-bold text-slate-200 transition"
            >
              <FaArrowLeft /> Hub
            </Link>
            <span className="text-xs font-extrabold text-emerald-400">
              Meraki Ranch
            </span>
          </div>

          <nav className="flex flex-wrap items-center gap-1.5 text-xs">
            {(
              [
                { id: 'about', label: '1. About' },
                { id: 'offerings', label: '2. What We Deal With' },
                { id: 'investors', label: '3. Calling for Investors' },
                { id: 'catalog', label: '4. Categories & Utilities' },
              ] as const
            ).map((nav) => (
              <button
                key={nav.id}
                type="button"
                onClick={() => jumpToSection(nav.id)}
                className={`px-3 py-1.5 rounded-xl font-bold border transition cursor-pointer ${
                  activeSection === nav.id
                    ? 'bg-emerald-400 text-slate-950 border-emerald-300'
                    : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700'
                }`}
              >
                {nav.label}
              </button>
            ))}
          </nav>
        </header>

        {/* Section 1: About Meraki Ranch (Background Image with Low Opacity) */}
        <div className="transition-transform duration-500 ease-out">
          <MerakiAboutSection />
        </div>

        {/* Section 2: What We Deal With (Scroll-Animated Display) */}
        <div
          style={{
            transform: `perspective(1200px) rotateX(${sec2RotateDeg.toFixed(2)}deg)`,
          }}
          className="transition-transform duration-300 ease-out"
        >
          <MerakiOfferingsSection />
        </div>

        {/* Section 3: Calling for Investors (Scroll-Animated Display) */}
        <div
          style={{
            transform: `perspective(1200px) rotateX(${(-sec3RotateDeg).toFixed(2)}deg)`,
          }}
          className="transition-transform duration-300 ease-out"
        >
          <MerakiInvestorsSection />
        </div>

        {/* Section 4: Clickable Ranch Categories & Circular Utilities */}
        <section id="catalog" className="scroll-mt-24 space-y-8 pt-2">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold uppercase tracking-wider text-emerald-400">
                Ranch Categories &mdash; Stories, Orders &amp; Chat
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
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold uppercase tracking-wider text-teal-300">
                Circular Utilities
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
          </div>
        </section>
      </div>
    </div>
  );
}
