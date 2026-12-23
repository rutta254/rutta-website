'use client';

import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import VenetiaChatRoom from '@/components/VenetiaChatRoom';
import {
  CATEGORY_LABELS,
  DEFAULT_VENETIA_LISTINGS,
  VENETIA_CATEGORIES,
  VENETIA_STORAGE_KEY,
  type VenetiaCategory,
  type VenetiaDeliveryChannel,
  type VenetiaListing,
} from '@/lib/venetiaCatalog';

const VENETIA_COLORS = ['#020617', '#1e1b4b', '#312e81'];

export default function VenetiaListingDetailPage() {
  const params = useParams<{ category: string; slug: string }>();
  const rawCategory = params?.category ?? 'apps';
  const category: VenetiaCategory = (VENETIA_CATEGORIES as readonly string[]).includes(rawCategory)
    ? (rawCategory as VenetiaCategory)
    : 'apps';
  const slug = params?.slug ?? '';

  const [listings, setListings] = useState<VenetiaListing[]>(DEFAULT_VENETIA_LISTINGS);
  const [channel, setChannel] = useState<VenetiaDeliveryChannel>('whatsapp');
  const [contact, setContact] = useState('');
  const [statusMessage, setStatusMessage] = useState('');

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
        // Ignore storage read errors
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [category]);

  const item = useMemo(
    () => listings.find((entry) => entry.category === category && entry.slug === slug),
    [listings, category, slug]
  );

  const meta = CATEGORY_LABELS[category];

  const handleQueueDelivery = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contact.trim()) {
      setStatusMessage('Enter a WhatsApp number, email, or Telegram username first.');
      return;
    }
    setStatusMessage(
      `Saved delivery preference (${channel}: ${contact.trim()}). Checkout across all platforms is pending / work in progress.`
    );
  };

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
        backHref={`/mr-universe/venetia/${category}`}
        backLabel={meta.title}
      />

      <main
        className="flex-1 px-4 sm:px-8 py-10"
        style={{
          background: `linear-gradient(to bottom, ${VENETIA_COLORS[0]}, ${VENETIA_COLORS[1]}, ${VENETIA_COLORS[2]})`,
        }}
      >
        <div className="max-w-3xl mx-auto space-y-6 page-in">
          {!item ? (
            <section className="rounded-2xl bg-black/35 border border-white/15 p-8 text-center space-y-3">
              <h1 className="text-2xl font-black text-white">Listing not found</h1>
              <p className="text-sm text-white/70">
                Check the {meta.title} catalog or update it in the Venetia admin manager.
              </p>
              <Link
                href={`/mr-universe/venetia/${category}`}
                className="inline-block px-4 py-2 rounded-xl bg-amber-400 text-slate-950 text-xs font-extrabold"
              >
                Back to {meta.title}
              </Link>
            </section>
          ) : (
            <>
              <section className="rounded-2xl bg-black/35 border border-white/15 p-6 sm:p-8 space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    {item.imageUrl ? (
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        className="w-14 h-14 rounded-2xl object-cover border border-white/15 shrink-0"
                      />
                    ) : (
                      <span
                        className="w-14 h-14 rounded-2xl bg-amber-400/15 border border-amber-400/30 flex items-center justify-center text-3xl shrink-0"
                        aria-hidden="true"
                      >
                        {item.logo}
                      </span>
                    )}
                    <div>
                      <h1 className="text-2xl sm:text-4xl font-black text-white">{item.name}</h1>
                      <p className="text-xs text-white/65">{item.billing}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-black text-amber-400">
                      KES {item.priceKes.toLocaleString()}
                    </p>
                    <p className="text-[11px] text-amber-200/80">Checkout: Pending (WIP)</p>
                  </div>
                </div>

                <p className="text-sm text-white/85 leading-relaxed">{item.description}</p>

                <div className="space-y-2">
                  <h2 className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
                    Supported Platforms
                  </h2>
                  <div className="flex flex-wrap gap-2">
                    {item.platforms.map((platform) => (
                      <span
                        key={platform}
                        className="px-3 py-1 rounded-full text-xs font-bold bg-slate-950/70 border border-white/15"
                      >
                        {platform}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="space-y-2 pt-2 border-t border-white/10">
                  <h2 className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
                    How to Install &amp; Activate
                  </h2>
                  <ol className="list-decimal list-inside space-y-1.5 text-sm text-white/85">
                    {item.installSteps.map((step) => (
                      <li key={step}>{step}</li>
                    ))}
                  </ol>
                </div>

                <form
                  onSubmit={handleQueueDelivery}
                  className="space-y-3 pt-4 border-t border-white/10"
                >
                  <h2 className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
                    How to Receive (WhatsApp, Email, or Telegram)
                  </h2>
                  <div className="flex flex-wrap gap-2">
                    {(
                      [
                        ['whatsapp', 'WhatsApp'],
                        ['email', 'Email'],
                        ['telegram', 'Telegram Username'],
                      ] as const
                    ).map(([value, label]) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setChannel(value)}
                        className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                          channel === value
                            ? 'bg-amber-400 text-slate-950 border-amber-300'
                            : 'bg-slate-950/70 text-white border-white/15'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  <input
                    required
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                    placeholder={
                      channel === 'whatsapp'
                        ? '+2547XXXXXXXX'
                        : channel === 'email'
                          ? 'name@example.com'
                          : '@username'
                    }
                    className="w-full rounded-xl bg-slate-950/80 border border-white/15 px-3.5 py-2.5 text-sm text-white"
                  />

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs text-amber-200/80">
                      Checkout across all platforms is pending (work in progress).
                    </span>
                    <button
                      type="submit"
                      className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold cursor-pointer"
                    >
                      Save Delivery Contact (Checkout Pending)
                    </button>
                  </div>

                  {statusMessage && (
                    <p className="rounded-xl bg-amber-400/15 border border-amber-400/40 px-4 py-2.5 text-xs text-amber-100">
                      {statusMessage}
                    </p>
                  )}
                </form>
              </section>

              <VenetiaChatRoom listingSlug={item.slug} listingName={item.name} />
            </>
          )}
        </div>
      </main>

      <SiteFooter name={`Venetia ${meta.title}`} background={VENETIA_COLORS[2]} />
    </div>
  );
}
