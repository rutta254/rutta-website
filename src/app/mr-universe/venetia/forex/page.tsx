'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import VenetiaChatRoom from '@/components/VenetiaChatRoom';
import {
  DEFAULT_VENETIA_LISTINGS,
  VENETIA_STORAGE_KEY,
  type VenetiaListing,
} from '@/lib/venetiaCatalog';

const VENETIA_COLORS = ['#020617', '#1e1b4b', '#312e81'];
const NOTES_STORAGE_KEY = 'venetia_forex_live_notes_v1';

type WatchRow = {
  symbol: string;
  price?: number | string;
  changePct?: number | string;
  error?: string;
};

type TraderNote = {
  id: string;
  pair: string;
  body: string;
  updatedAt: string;
};

const TELEGRAM_GROUP_URL =
  process.env.NEXT_PUBLIC_VENETIA_TG_GROUP_URL || 'https://t.me/venetiaforex';
const TELEGRAM_ADMIN_URL =
  process.env.NEXT_PUBLIC_VENETIA_TG_ADMIN_URL || 'https://t.me/venetia_admin';
const YOUTUBE_CHANNEL_URL =
  process.env.NEXT_PUBLIC_VENETIA_YT_URL || 'https://www.youtube.com/@venetiaforex';
const GROUP_CALL_URL =
  process.env.NEXT_PUBLIC_VENETIA_FOREX_CALL_URL || '';

function toYouTubeEmbedUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const url = new URL(trimmed);
    if (url.hostname.includes('youtu.be')) {
      const id = url.pathname.replace('/', '');
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
    const v = url.searchParams.get('v');
    if (v) return `https://www.youtube.com/embed/${v}`;
    if (url.pathname.includes('/embed/')) return trimmed;
  } catch {
    return null;
  }
  return null;
}

export default function VenetiaForexPage() {
  const [packs, setPacks] = useState<VenetiaListing[]>(() =>
    DEFAULT_VENETIA_LISTINGS.filter((i) => i.category === 'forex')
  );
  const [watchlist, setWatchlist] = useState<WatchRow[]>([
    { symbol: 'EUR/USD', price: '—' },
    { symbol: 'GBP/USD', price: '—' },
    { symbol: 'XAU/USD', price: '—' },
    { symbol: 'USD/JPY', price: '—' },
  ]);
  const [selectedPair, setSelectedPair] = useState('EUR/USD');

  // YouTube study video state (admin/user can paste a link to preview)
  const [ytInput, setYtInput] = useState(
    process.env.NEXT_PUBLIC_VENETIA_FOREX_FEATURED_YT || ''
  );
  const embedUrl = useMemo(() => toYouTubeEmbedUrl(ytInput), [ytInput]);

  // AI Trade Desk assistant state
  const [aiBias, setAiBias] = useState('London / NY overlap liquidity & session highs');
  const [aiRisk, setAiRisk] = useState('1% max risk, wait for H1 close');
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiReply, setAiReply] = useState(
    'Select a pair, log your bias and invalidation, and ask AI to stress-test your checklist (spread, news window, R:R).'
  );
  const [aiLoading, setAiLoading] = useState(false);

  // Live trader notes
  const [notes, setNotes] = useState<TraderNote[]>([]);
  const [noteDraft, setNoteDraft] = useState('');

  // Chat mode toggle: pre-purchase admin DM vs group room
  const [chatRoomMode, setChatRoomMode] = useState<'admin' | 'group'>('admin');

  useEffect(() => {
    let cancelled = false;
    async function loadPacks() {
      try {
        const res = await fetch('/api/venetia/listings?category=forex', { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          if (!cancelled && Array.isArray(data.listings) && data.listings.length > 0) {
            setPacks(data.listings);
            return;
          }
        }
      } catch {
        // Fallback below
      }
      try {
        const saved = window.localStorage.getItem(VENETIA_STORAGE_KEY);
        if (saved && !cancelled) {
          const parsed = JSON.parse(saved) as VenetiaListing[];
          const forexOnly = parsed.filter((i) => i.category === 'forex');
          if (forexOnly.length > 0) setPacks(forexOnly);
        }
      } catch {
        // Keep defaults
      }
    }
    loadPacks();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let active = true;
    async function pollWatchlist() {
      try {
        const res = await fetch('/api/forex/watchlist', { cache: 'no-store' });
        if (!res.ok || !active) return;
        const data = await res.json();
        const rows = Array.isArray(data?.items) ? data.items : Array.isArray(data) ? data : null;
        if (rows && rows.length > 0) setWatchlist(rows);
      } catch {
        // Keep last good prices
      }
    }
    pollWatchlist();
    const t = window.setInterval(pollWatchlist, 15000);
    return () => {
      active = false;
      window.clearInterval(t);
    };
  }, []);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(NOTES_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as TraderNote[];
        if (Array.isArray(parsed)) setNotes(parsed);
      }
    } catch {
      // Ignore
    }
  }, []);

  const saveNote = (e: React.FormEvent) => {
    e.preventDefault();
    const body = noteDraft.trim();
    if (!body) return;
    const next: TraderNote[] = [
      {
        id: `note-${Date.now()}`,
        pair: selectedPair,
        body,
        updatedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
      ...notes,
    ].slice(0, 30);
    setNotes(next);
    window.localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(next));
    setNoteDraft('');
  };

  const deleteNote = (id: string) => {
    const next = notes.filter((n) => n.id !== id);
    setNotes(next);
    window.localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(next));
  };

  const runAiCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    if (aiLoading) return;
    setAiLoading(true);
    try {
      const res = await fetch('/api/venetia/forex-ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pair: selectedPair,
          bias: aiBias,
          riskRule: aiRisk,
          question: aiPrompt.trim() || 'Review my setup checklist and invalidation.',
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.reply) {
          setAiReply(String(data.reply));
          return;
        }
      }
      setAiReply(
        `${selectedPair} Checklist: Confirm higher-timeframe structure, check high-impact releases before entry, define hard invalidation (${aiRisk}), and avoid chasing spreads.`
      );
    } finally {
      setAiLoading(false);
    }
  };

  const tvSymbol = `FX:${selectedPair.replace('/', '')}`;

  return (
    <div
      className="min-h-screen flex flex-col text-slate-100 overflow-x-hidden"
      style={{ backgroundColor: VENETIA_COLORS[0] }}
    >
      <SiteHeader
        initials="VN"
        nameFirst="Venetia"
        nameSecond="Forex"
        accent="amber"
        backHref="/mr-universe/venetia"
        backLabel="Venetia"
      />

      <main
        className="flex-1 px-4 sm:px-6 py-6 space-y-6"
        style={{
          background: `linear-gradient(to bottom, ${VENETIA_COLORS[0]}, ${VENETIA_COLORS[1]}, ${VENETIA_COLORS[2]})`,
        }}
      >
        <div className="max-w-7xl mx-auto space-y-6">
          {/* Hero: Who We Are + Telegram / YouTube / Group Call Toggles */}
          <section className="rounded-2xl bg-black/40 border border-white/15 p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
            <div className="space-y-2 max-w-2xl">
              <p className="text-[11px] font-extrabold uppercase tracking-widest text-amber-300">
                Venetia Forex Desk &bull; Research, Bots &amp; Community
              </p>
              <h1 className="text-2xl sm:text-4xl font-black text-white">
                Venetia <span className="text-amber-400">Forex</span>
              </h1>
              <p className="text-sm text-white/80 leading-relaxed">
                We publish daily market insights, structured studies, analytical bots, and study packs.
                Members are expected to journal setups, respect risk limits, and treat every output as
                analysis—not financial advice.
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5 shrink-0">
              <a
                href={TELEGRAM_GROUP_URL}
                target="_blank"
                rel="noreferrer"
                className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold transition"
              >
                Telegram Group &rarr;
              </a>
              <a
                href={TELEGRAM_ADMIN_URL}
                target="_blank"
                rel="noreferrer"
                className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-bold transition"
              >
                Admin DM
              </a>
              <a
                href={YOUTUBE_CHANNEL_URL}
                target="_blank"
                rel="noreferrer"
                className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-bold transition"
              >
                YouTube Channel
              </a>
              {GROUP_CALL_URL ? (
                <a
                  href={GROUP_CALL_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="px-4 py-2.5 rounded-xl bg-emerald-400/20 hover:bg-emerald-400/30 border border-emerald-300/40 text-emerald-200 text-xs font-extrabold transition"
                >
                  Join Live Group Call
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => setChatRoomMode('group')}
                  className="px-4 py-2.5 rounded-xl bg-white/10 border border-white/15 text-xs font-bold text-white/80 cursor-pointer"
                  title="Set NEXT_PUBLIC_VENETIA_FOREX_CALL_URL for external voice/video rooms"
                >
                  Group Room (Call Link Pending)
                </button>
              )}
            </div>
          </section>

          {/* Watchlist (Left) + Chart & AI Desk (Right) */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-4 rounded-2xl bg-black/35 border border-white/15 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-black text-white">Live Watchlist</h2>
                <span className="text-[11px] text-amber-300 font-bold">Auto-refresh 15s</span>
              </div>
              <div className="space-y-2">
                {watchlist.map((row) => {
                  const active = row.symbol === selectedPair;
                  return (
                    <button
                      key={row.symbol}
                      type="button"
                      onClick={() => setSelectedPair(row.symbol)}
                      className={`w-full flex items-center justify-between rounded-xl px-3.5 py-2.5 border text-left transition cursor-pointer ${
                        active
                          ? 'bg-amber-400/15 border-amber-400'
                          : 'bg-slate-950/60 border-white/10 hover:border-white/25'
                      }`}
                    >
                      <span className="text-xs font-black text-white">{row.symbol}</span>
                      <span className="text-xs font-mono text-amber-200">
                        {row.error ? 'Partial' : row.price ?? '—'}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="pt-2 border-t border-white/10 space-y-1.5">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
                  Daily Market Insights
                </h3>
                <p className="text-xs text-white/75 leading-relaxed">
                  Active pair: <strong className="text-white">{selectedPair}</strong>. Mark prior
                  session highs/lows, verify spread expansion around CPI/rate releases, and log your
                  thesis in Live Notes before taking a seat.
                </p>
              </div>
            </div>

            <div className="lg:col-span-8 space-y-4">
              <div className="rounded-2xl bg-black/35 border border-white/15 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-black text-white">Chart View — {selectedPair}</h2>
                  <span className="text-[11px] text-white/60">{tvSymbol}</span>
                </div>
                <div className="aspect-video w-full rounded-xl overflow-hidden border border-white/10 bg-slate-950">
                  <iframe
                    title={`Chart ${selectedPair}`}
                    src={`https://s.tradingview.com/widgetembed/?symbol=${encodeURIComponent(
                      tvSymbol
                    )}&interval=60&theme=dark&style=1&timezone=Africa%2FNairobi`}
                    className="w-full h-full"
                    loading="lazy"
                  />
                </div>
              </div>

              <form
                onSubmit={runAiCheck}
                className="rounded-2xl bg-black/35 border border-white/15 p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-black text-amber-300">Venetia AI Trade Co-Pilot</h2>
                  <span className="text-[11px] text-white/60">Structure &amp; risk check</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    value={aiBias}
                    onChange={(e) => setAiBias(e.target.value)}
                    placeholder="Market bias / session note"
                    className="rounded-xl bg-slate-950/80 border border-white/15 px-3 py-2 text-xs text-white"
                  />
                  <input
                    value={aiRisk}
                    onChange={(e) => setAiRisk(e.target.value)}
                    placeholder="Risk rule / invalidation"
                    className="rounded-xl bg-slate-950/80 border border-white/15 px-3 py-2 text-xs text-white"
                  />
                </div>
                <div className="flex gap-2">
                  <input
                    value={aiPrompt}
                    onChange={(e) => setAiPrompt(e.target.value)}
                    placeholder="Ask AI about liquidity, correlation, or trade checklist..."
                    className="flex-1 rounded-xl bg-slate-950/80 border border-white/15 px-3 py-2 text-xs text-white"
                  />
                  <button
                    type="submit"
                    disabled={aiLoading}
                    className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold disabled:opacity-50 cursor-pointer"
                  >
                    {aiLoading ? 'Checking...' : 'Analyze'}
                  </button>
                </div>
                <p className="rounded-xl bg-slate-950/70 border border-white/10 p-3 text-xs text-white/85 leading-relaxed">
                  {aiReply}
                </p>
              </form>
            </div>
          </section>

          {/* Packs & Analysis Bots (Admin-controlled via VenetiaAdminManager) */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-black text-white">
                Analysis <span className="text-amber-400">Packs &amp; Bots</span>
              </h2>
              <Link href="/admin/venetia" className="text-xs font-bold text-amber-300">
                Manage in Admin &rarr;
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {packs.length === 0 ? (
                <div className="col-span-full rounded-2xl bg-black/35 border border-white/15 p-6 text-xs text-white/70">
                  No Forex packs published yet. Add bots, studies, or packs under{' '}
                  <strong className="text-amber-300">Forex</strong> in the Venetia admin manager.
                </div>
              ) : (
                packs.map((item) => (
                  <Link
                    key={item.id}
                    href={`/mr-universe/venetia/forex/${item.slug}`}
                    className="rounded-2xl bg-black/35 border border-white/15 hover:border-amber-400 p-4 flex flex-col justify-between gap-3 transition"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-black text-white">
                          {item.logo} {item.name}
                        </h3>
                        <p className="text-xs text-white/70 mt-1">{item.shortDesc}</p>
                      </div>
                      <span className="text-xs font-extrabold px-2.5 py-1 rounded-full bg-amber-400/15 text-amber-300 border border-amber-400/30 shrink-0">
                        KES {item.priceKes.toLocaleString()}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] pt-2 border-t border-white/10">
                      <span className="text-white/60">{item.billing}</span>
                      <span className="font-bold text-amber-300">Inspect &amp; Chat &rarr;</span>
                    </div>
                  </Link>
                ))
              )}
            </div>
          </section>

          {/* Video Study Slot (16:9 / widescreen) + Live Trader Notes + Group/Admin Chat */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-5 space-y-5">
              <div className="rounded-2xl bg-black/35 border border-white/15 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-black text-white">YouTube Breakdown</h2>
                  <a
                    href={YOUTUBE_CHANNEL_URL}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-bold text-amber-300"
                  >
                    Subscribe &rarr;
                  </a>
                </div>
                <div className="aspect-video w-full rounded-xl overflow-hidden border border-white/10 bg-slate-950 flex items-center justify-center">
                  {embedUrl ? (
                    <iframe
                      title="Venetia Forex Breakdown"
                      src={embedUrl}
                      className="w-full h-full"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  ) : (
                    <p className="text-xs text-white/60 px-4 text-center">
                      Paste a YouTube watch or share URL below to embed a breakdown.
                    </p>
                  )}
                </div>
                <input
                  value={ytInput}
                  onChange={(e) => setYtInput(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=..."
                  className="w-full rounded-xl bg-slate-950/80 border border-white/15 px-3 py-2 text-xs text-white"
                />
              </div>

              <div className="rounded-2xl bg-black/35 border border-white/15 p-4 space-y-3">
                <h2 className="text-sm font-black text-white">Live Trader Notes</h2>
                <form onSubmit={saveNote} className="flex gap-2">
                  <input
                    value={noteDraft}
                    onChange={(e) => setNoteDraft(e.target.value)}
                    placeholder={`Record a ${selectedPair} observation...`}
                    className="flex-1 rounded-xl bg-slate-950/80 border border-white/15 px-3 py-2 text-xs text-white"
                  />
                  <button
                    type="submit"
                    className="px-3.5 py-2 rounded-xl bg-amber-400 text-slate-950 text-xs font-extrabold cursor-pointer"
                  >
                    Save
                  </button>
                </form>
                <div className="max-h-52 overflow-y-auto space-y-2 pr-1">
                  {notes.length === 0 ? (
                    <p className="text-xs text-white/50">No saved notes yet.</p>
                  ) : (
                    notes.map((n) => (
                      <div
                        key={n.id}
                        className="rounded-xl bg-slate-950/70 border border-white/10 p-3 flex items-start justify-between gap-2"
                      >
                        <div className="text-xs">
                          <span className="font-bold text-amber-300">{n.pair}</span>{' '}
                          <span className="text-[10px] text-white/50">&bull; {n.updatedAt}</span>
                          <p className="text-white/85 mt-0.5">{n.body}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => deleteNote(n.id)}
                          className="text-[11px] text-rose-300 hover:underline shrink-0 cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 space-y-3">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setChatRoomMode('admin')}
                  className={`px-4 py-2 rounded-xl text-xs font-extrabold border cursor-pointer ${
                    chatRoomMode === 'admin'
                      ? 'bg-amber-400 text-slate-950 border-amber-300'
                      : 'bg-black/35 text-white border-white/15'
                  }`}
                >
                  Pre-Purchase Admin Chat
                </button>
                <button
                  type="button"
                  onClick={() => setChatRoomMode('group')}
                  className={`px-4 py-2 rounded-xl text-xs font-extrabold border cursor-pointer ${
                    chatRoomMode === 'group'
                      ? 'bg-amber-400 text-slate-950 border-amber-300'
                      : 'bg-black/35 text-white border-white/15'
                  }`}
                >
                  Venetia Forex Member Room
                </button>
              </div>

              <VenetiaChatRoom
                listingSlug={chatRoomMode === 'group' ? 'forex-member-room' : 'forex-desk-admin'}
                listingName={
                  chatRoomMode === 'group' ? 'Venetia Forex Group' : 'Venetia Forex Admin'
                }
              />
            </div>
          </section>
        </div>
      </main>

      <SiteFooter name="Venetia Forex" background={VENETIA_COLORS[2]} />
    </div>
  );
}
