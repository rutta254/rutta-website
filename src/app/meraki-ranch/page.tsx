'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import { MERAKI_SEED_ITEMS, type MerakiRanchItem } from '@/lib/merakiRanchData';

const STAGE_PALETTES = [
  'linear-gradient(180deg, #052e16 0%, #064e3b 55%, #020617 100%)', // Section 1: About
  'linear-gradient(180deg, #064e3b 0%, #115e59 55%, #0f172a 100%)', // Section 2: Toggles
  'linear-gradient(180deg, #451a03 0%, #78350f 55%, #020617 100%)', // Section 3: Investors
];

export default function MerakiRanchPage() {
  const [paletteIndex, setPaletteIndex] = useState(0);
  const [items, setItems] = useState<MerakiRanchItem[]>(MERAKI_SEED_ITEMS);
  const [pledgeTier, setPledgeTier] = useState('$5,000');
  const [investorEmail, setInvestorEmail] = useState('');
  const [pledgeSent, setPledgeSent] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight <= 0) return;
      const ratio = window.scrollY / docHeight;
      if (ratio < 0.34) setPaletteIndex(0);
      else if (ratio < 0.72) setPaletteIndex(1);
      else setPaletteIndex(2);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch('/api/meraki/items', { cache: 'no-store' });
        if (!res.ok) return;
        const data = await res.json();
        if (active && Array.isArray(data?.items) && data.items.length > 0) {
          const mapped: MerakiRanchItem[] = data.items.map((row: Record<string, unknown>) => ({
            slug: String(row.slug),
            title: String(row.title),
            section: (row.section as MerakiRanchItem['section']) || 'category',
            groupLabel:
              row.section === 'utility' ? 'Circular Operations' : 'Crops & Feeds',
            tagline: String(row.tagline || ''),
            location: 'Kagera Province, Northern Tanzania',
            priceKes: Number(row.priceKes || 0),
            unitLabel: String(row.unitLabel || 'unit'),
            inStock: Boolean(row.inStock ?? true),
            coverImage:
              String(row.imageUrl || '') ||
              'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1200&q=80',
            gallery: Array.isArray(row.galleryUrls) && row.galleryUrls.length > 0
              ? (row.galleryUrls as string[])
              : MERAKI_SEED_ITEMS[0].gallery,
            story: String(row.story || ''),
            varietiesOrNotes: [],
            cycleStages: [],
          }));
          setItems(mapped);
        }
      } catch {
        // Keep seeded defaults
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="min-h-screen flex flex-col text-slate-100 overflow-x-hidden bg-slate-950">
      <SiteHeader initials="MR" nameFirst="Meraki" nameSecond="Ranch" accent="emerald" />

      <main
        className="flex-1 transition-[background] duration-700 px-4 sm:px-8 py-12 space-y-24"
        style={{ background: STAGE_PALETTES[paletteIndex] }}
      >
        {/* 1. About */}
        <section className="max-w-4xl mx-auto text-center space-y-5 rounded-3xl border border-white/15 bg-black/35 backdrop-blur-md p-8 sm:p-12 relative overflow-hidden">
          <img
            src="https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1600&q=80"
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-20"
          />
          <div className="relative z-10 space-y-4">
            <span className="inline-block text-[11px] font-extrabold uppercase tracking-widest px-3 py-1 rounded-full bg-emerald-400/15 text-emerald-300 border border-emerald-400/30">
              Section 01 &bull; About
            </span>
            <h1 className="text-4xl sm:text-6xl font-black text-white tracking-tight">
              Meraki <span className="text-emerald-300">Ranch</span>
            </h1>
            <p className="text-sm sm:text-base font-semibold text-emerald-100/90 max-w-2xl mx-auto">
              ESG-aligned circular ranch &amp; produce enterprise &bull; Kagera, Northern Tanzania
            </p>
            <p className="text-sm text-white/80 max-w-2xl mx-auto leading-relaxed">
              Starting from family banana plots and scaling toward self-sustaining livestock, feeds,
              solar pumping, and biodigester operations.
            </p>
          </div>
        </section>

        {/* 2. What We Deal With (Live Clickable Toggles) */}
        <section className="max-w-5xl mx-auto space-y-7 text-center">
          <div className="space-y-2">
            <span className="text-[11px] font-extrabold uppercase tracking-widest text-teal-300">
              Section 02 &bull; Live Toggles
            </span>
            <h2 className="text-3xl sm:text-5xl font-black text-white">What We Deal With</h2>
            <p className="text-sm text-white/75 max-w-xl mx-auto">
              Click Bananas, Feeds, Crops, or Circular Operations to inspect varieties, lifecycle
              steps, gallery photos, and supply inquiries.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {items.map((item) => (
              <Link
                key={item.slug}
                href={`/meraki-ranch/${item.slug}`}
                className="group rounded-2xl border border-white/15 bg-black/35 hover:border-emerald-300 overflow-hidden flex flex-col text-center transition hover:-translate-y-1"
              >
                <img
                  src={item.coverImage}
                  alt={item.title}
                  className="w-full h-36 object-cover"
                />
                <div className="p-4 flex-1 flex flex-col justify-between gap-2">
                  <div className="space-y-1">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                      {item.groupLabel}
                    </p>
                    <h3 className="text-lg font-black text-white group-hover:text-emerald-300 transition">
                      {item.title}
                    </h3>
                    <p className="text-xs text-white/70 line-clamp-2">{item.tagline}</p>
                  </div>
                  <span className="text-xs font-extrabold text-amber-300 pt-2">
                    Open Toggle &rarr;
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* 3. Calling for Investors */}
        <section className="max-w-3xl mx-auto text-center space-y-6 rounded-3xl border border-amber-300/30 bg-black/40 p-8 sm:p-10">
          <span className="text-[11px] font-extrabold uppercase tracking-widest text-amber-300">
            Section 03 &bull; Calling for Investors
          </span>
          <h2 className="text-3xl sm:text-5xl font-black text-white">
            Invest From Day One
          </h2>
          <p className="text-sm text-white/80 max-w-xl mx-auto leading-relaxed">
            Land and bananas are already in place. Backing supports avocado expansion, circular
            feed machinery, borehole &amp; solar pumping, and phased livestock growth.
          </p>

          <div className="flex flex-wrap justify-center gap-2">
            {['$1,000', '$5,000', '$15,000', '$25,000+'].map((tier) => (
              <button
                key={tier}
                type="button"
                onClick={() => {
                  setPledgeTier(tier);
                  setPledgeSent(false);
                }}
                className={`px-4 py-2 rounded-xl text-xs font-extrabold border cursor-pointer ${
                  pledgeTier === tier
                    ? 'bg-amber-400 text-slate-950 border-amber-300'
                    : 'bg-slate-950/70 text-white border-white/15'
                }`}
              >
                {tier}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              setPledgeSent(true);
            }}
            className="flex flex-col sm:flex-row gap-3 max-w-lg mx-auto"
          >
            <input
              type="email"
              required
              value={investorEmail}
              onChange={(e) => setInvestorEmail(e.target.value)}
              placeholder="Investor email or contact"
              className="flex-1 rounded-xl bg-slate-950/80 border border-white/15 px-4 py-2.5 text-sm text-white"
            />
            <button
              type="submit"
              className="rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 px-5 py-2.5 text-xs font-extrabold cursor-pointer"
            >
              Register Pledge
            </button>
          </form>

          {pledgeSent && (
            <p className="text-xs text-emerald-200 bg-emerald-500/15 border border-emerald-400/35 rounded-xl px-4 py-2.5">
              Logged interest for {pledgeTier} ({investorEmail}).
            </p>
          )}
        </section>
      </main>

      <SiteFooter name="Meraki Ranch" background="#020617" />
    </div>
  );
}
