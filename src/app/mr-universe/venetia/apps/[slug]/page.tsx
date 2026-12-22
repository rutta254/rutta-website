'use client';

import { useEffect, useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import {
  DEFAULT_VENETIA_LISTINGS,
  VENETIA_STORAGE_KEY,
  type VenetiaDeliveryChannel,
  type VenetiaListing,
} from '@/lib/venetiaCatalog';

const VENETIA_COLORS = ['#020617', '#1e1b4b', '#312e81'];

export default function VenetiaAppDetailPage() {
  const params = useParams<{ slug: string }>();
  const searchParams = useSearchParams();
  const slug = params?.slug ?? '';
  const initialMode = searchParams.get('mode') === 'install' ? 'install' : 'purchase';

  const [listings, setListings] = useState<VenetiaListing[]>(DEFAULT_VENETIA_LISTINGS);
  const [mode, setMode] = useState<'install' | 'purchase'>(initialMode);
  const [channel, setChannel] = useState<VenetiaDeliveryChannel>('whatsapp');
  const [contact, setContact] = useState('');
  const [statusMessage, setStatusMessage] = useState('');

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
      // Keep defaults
    }
  }, []);

  const app = useMemo(
    () => listings.find((entry) => entry.slug === slug),
    [listings, slug]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contact.trim()) {
      setStatusMessage('Enter a WhatsApp number/username, Telegram username, or Email.');
      return;
    }
    setStatusMessage(
      `Queued ${app?.name ?? 'app'} delivery via ${channel} (${contact.trim()}). Unified checkout is still pending / work in progress.`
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
        nameSecond="Apps"
        accent="amber"
        backHref="/mr-universe/venetia/apps"
        backLabel="All Apps"
      />

      <main
        className="flex-1 px-4 sm:px-8 py-10"
        style={{
          background: `linear-gradient(to bottom, ${VENETIA_COLORS[0]}, ${VENETIA_COLORS[1]}, ${VENETIA_COLORS[2]})`,
        }}
      >
        <div className="max-w-3xl mx-auto space-y-6 page-in">
          {!app ? (
            <section className="rounded-2xl bg-black/35 border border-white/15 p-8 text-center">
              <h1 className="text-2xl font-black text-white">App not found</h1>
            </section>
          ) : (
            <section className="rounded-2xl bg-black/35 border border-white/15 p-6 sm:p-8 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  {app.imageUrl ? (
                    <img
                      src={app.imageUrl}
                      alt={app.name}
                      className="w-16 h-16 rounded-2xl object-cover border border-white/15"
                    />
                  ) : (
                    <span className="w-16 h-16 rounded-2xl bg-amber-400/15 border border-amber-400/30 flex items-center justify-center text-4xl">
                      {app.logo}
                    </span>
                  )}
                  <div>
                    <h1 className="text-2xl sm:text-4xl font-black text-white">{app.name}</h1>
                    <p className="text-xs text-white/65">{app.billing}</p>
                  </div>
                </div>

                <div className="text-right">
                  <p className="text-2xl font-black text-amber-400">
                    KES {app.priceKes.toLocaleString()}
                  </p>
                  <p className="text-[11px] text-amber-200/80">Checkout Pending (WIP)</p>
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setMode('install')}
                  className={`px-4 py-2 rounded-xl text-xs font-extrabold border cursor-pointer ${
                    mode === 'install'
                      ? 'bg-sky-400 text-slate-950 border-sky-300'
                      : 'bg-slate-950/70 text-white border-white/15'
                  }`}
                >
                  How to Install
                </button>
                <button
                  type="button"
                  onClick={() => setMode('purchase')}
                  className={`px-4 py-2 rounded-xl text-xs font-extrabold border cursor-pointer ${
                    mode === 'purchase'
                      ? 'bg-amber-400 text-slate-950 border-amber-300'
                      : 'bg-slate-950/70 text-white border-white/15'
                  }`}
                >
                  Purchase &amp; Delivery
                </button>
              </div>

              <p className="text-sm text-white/85 leading-relaxed">{app.description}</p>

              <div className="space-y-2">
                <h2 className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
                  Supported Platforms
                </h2>
                <div className="flex flex-wrap gap-2">
                  {app.platforms.map((platform) => (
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
                  How to Install
                </h2>
                <ol className="list-decimal list-inside space-y-1.5 text-sm text-white/85">
                  {app.installSteps.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
              </div>

              <form onSubmit={handleSubmit} className="space-y-3 pt-4 border-t border-white/10">
                <h2 className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
                  How to Receive After Purchase
                </h2>
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      ['whatsapp', 'WhatsApp'],
                      ['telegram', 'Telegram Username'],
                      ['email', 'Email'],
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
                      ? 'WhatsApp number or @handle (e.g. +2547...)'
                      : channel === 'telegram'
                        ? 'Telegram @username'
                        : 'name@example.com'
                  }
                  className="w-full rounded-xl bg-slate-950/80 border border-white/15 px-3.5 py-2.5 text-sm text-white"
                />

                <button
                  type="submit"
                  className="w-full rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 py-2.5 text-xs font-extrabold cursor-pointer"
                >
                  Save Delivery Info (Checkout Pending)
                </button>

                {statusMessage && (
                  <p className="rounded-xl bg-amber-400/15 border border-amber-400/40 px-4 py-2.5 text-xs text-amber-100">
                    {statusMessage}
                  </p>
                )}
              </form>
            </section>
          )}
        </div>
      </main>

      <SiteFooter name="Venetia Apps" background={VENETIA_COLORS[2]} />
    </div>
  );
}
