'use client';

import { Suspense, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';

type VenetiaProduct = {
  slug: string;
  category: 'Files' | 'Writing Tools' | 'Family Seats';
  title: string;
  priceKes: number;
  billing: string;
  summary: string;
};

const VENETIA_COLORS = ['#020617', '#1e1b4b', '#312e81'];

const CATALOG: VenetiaProduct[] = [
  {
    slug: 'research-templates-pack',
    category: 'Files',
    title: 'Cloud & Research Docs Pack',
    priceKes: 950,
    billing: 'One-time file',
    summary: 'Structured briefs, citation sheets, and delivery checklists.',
  },
  {
    slug: 'writer-workspace-pass',
    category: 'Writing Tools',
    title: 'Editorial Workspace Pass',
    priceKes: 1800,
    billing: '30-day access',
    summary: 'Legitimate client-ready writing kit and draft vault slot.',
  },
  {
    slug: 'family-media-seat',
    category: 'Family Seats',
    title: 'Authorized Family Seat Lease',
    priceKes: 650,
    billing: 'Per cycle',
    summary: 'Time-boxed member access for household/family-managed plans.',
  },
];

const PAYMENT_METHODS = [
  'M-Pesa STK',
  'Card (Paystack)',
  'Bank Transfer',
  'K-Bill',
  'Binance Pay',
] as const;

function VenetiaShopContent() {
  const searchParams = useSearchParams();
  const source = searchParams.get('src') || searchParams.get('utm_source') || 'direct';
  const preselectedSlug = searchParams.get('item') || '';

  const [filter, setFilter] = useState<'All' | VenetiaProduct['category']>('All');
  const [selectedSlug, setSelectedSlug] = useState<string>(preselectedSlug);
  const [paymentMethod, setPaymentMethod] = useState<(typeof PAYMENT_METHODS)[number]>('M-Pesa STK');
  const [notice, setNotice] = useState('');

  const visibleItems = useMemo(
    () => (filter === 'All' ? CATALOG : CATALOG.filter((p) => p.category === filter)),
    [filter]
  );

  const activeProduct = CATALOG.find((p) => p.slug === selectedSlug) || null;

  return (
    <div
      className="min-h-screen flex flex-col text-slate-100 overflow-x-hidden"
      style={{ backgroundColor: VENETIA_COLORS[0] }}
    >
      <SiteHeader
        initials="VN"
        nameFirst="Venetia"
        nameSecond="Shop"
        accent="amber"
        backHref="/mr-universe"
        backLabel="Mr. Universe"
      />

      <main
        className="flex-1 px-4 sm:px-8 py-10"
        style={{
          background: `linear-gradient(to bottom, ${VENETIA_COLORS[0]}, ${VENETIA_COLORS[1]}, ${VENETIA_COLORS[2]})`,
        }}
      >
        <div className="max-w-6xl mx-auto space-y-8 page-in">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-6">
            <div className="space-y-1.5">
              <p className="text-xs font-extrabold uppercase tracking-widest text-amber-300">
                Channel: {source}
              </p>
              <h1 className="text-3xl sm:text-5xl font-black text-white">
                Venetia <span className="text-amber-400">Cloud Shop</span>
              </h1>
              <p className="text-sm text-white/70 max-w-xl">
                Files, writing kits, and time-boxed vault deliveries with unified checkout.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {(['All', 'Files', 'Writing Tools', 'Family Seats'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFilter(tab)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                    filter === tab
                      ? 'bg-amber-400 text-slate-950 border-amber-300'
                      : 'bg-black/30 text-slate-200 border-white/15 hover:border-amber-400/60'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          {notice && (
            <div className="rounded-xl bg-amber-400/15 border border-amber-400/40 px-4 py-3 text-xs text-amber-100">
              {notice}
            </div>
          )}

          <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {visibleItems.map((item) => (
              <article
                key={item.slug}
                className="rounded-2xl bg-black/30 border border-white/10 p-6 flex flex-col justify-between gap-5"
              >
                <div className="space-y-2">
                  <span className="inline-block text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-300 border border-amber-400/30">
                    {item.category}
                  </span>
                  <h2 className="text-xl font-black text-white">{item.title}</h2>
                  <p className="text-xs text-white/70 leading-relaxed">{item.summary}</p>
                </div>

                <div className="space-y-3 pt-3 border-t border-white/10">
                  <div className="flex items-baseline justify-between">
                    <span className="text-lg font-black text-amber-300">
                      KES {item.priceKes.toLocaleString()}
                    </span>
                    <span className="text-[11px] text-white/60">{item.billing}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedSlug(item.slug);
                      setNotice('');
                    }}
                    className="w-full rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 py-2.5 text-xs font-extrabold transition cursor-pointer"
                  >
                    Select &amp; Checkout
                  </button>
                </div>
              </article>
            ))}
          </section>

          {activeProduct && (
            <section className="rounded-2xl bg-slate-950/75 border border-amber-400/30 p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs uppercase font-bold text-amber-300">Checkout Draft</p>
                  <h3 className="text-xl font-black text-white">
                    {activeProduct.title} — KES {activeProduct.priceKes.toLocaleString()}
                  </h3>
                </div>
                <span className="text-xs text-white/60">Attribution: {source}</span>
              </div>

              <div className="flex flex-wrap gap-2">
                {PAYMENT_METHODS.map((method) => (
                  <button
                    key={method}
                    type="button"
                    onClick={() => setPaymentMethod(method)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                      paymentMethod === method
                        ? 'bg-amber-400 text-slate-950 border-amber-300'
                        : 'bg-black/30 text-slate-200 border-white/15'
                    }`}
                  >
                    {method}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() =>
                  setNotice(
                    `Ready to initiate ${paymentMethod} for "${activeProduct.title}" (source: ${source}). Connect POST /api/payments/initiate next.`
                  )
                }
                className="rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 px-5 py-2.5 text-xs font-extrabold transition cursor-pointer"
              >
                Continue with {paymentMethod}
              </button>
            </section>
          )}
        </div>
      </main>

      <SiteFooter name="Venetia Shop" background={VENETIA_COLORS[2]} />
    </div>
  );
}

export default function VenetiaPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-950 text-white p-8">Loading...</div>}>
      <VenetiaShopContent />
    </Suspense>
  );
}