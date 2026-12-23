'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useState, useEffect } from 'react';
import { signOut } from 'next-auth/react';
import SiteFooter from '@/components/SiteFooter';
import { Slide, SlideHeading, card } from '@/components/Slide';

type UserProfile = {
  id: string;
  name: string | null;
  username: string | null;
  image: string | null;
  role: string;
  clientNumber: number | null;
  profileComplete: boolean;
} | null;

// Hub colours, top to bottom (deep navy fading into indigo).
const HUB_COLORS = ['#020617', '#0b1437', '#16164a', '#1e1b5e'];

function SessionTimer() {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    const key = 'rg_session_start';
    let start = localStorage.getItem(key);
    if (!start) {
      start = Date.now().toString();
      localStorage.setItem(key, start);
    }
    const updateTimer = () => {
      const elapsed = Math.floor((Date.now() - parseInt(start!, 10)) / 1000);
      setSeconds(elapsed);
    };
    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, []);

  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  const pad = (n: number) => String(n).padStart(2, '0');

  return (
    <div className="flex items-center gap-2">
      <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
      <span className="text-xs font-mono font-semibold text-emerald-400 tracking-widest">
        Session {h > 0 ? `${pad(h)}:` : ''}
        {pad(m)}:{pad(s)}
      </span>
    </div>
  );
}

function HayaGroupCard() {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="flex flex-col">
      <button
        type="button"
        onClick={() => setExpanded(!expanded)}
        aria-expanded={expanded}
        className={`${card} text-left space-y-3 border transition hover:border-blue-400/50 hover:-translate-y-1`}
      >
        <span className="w-12 h-12 rounded-xl border flex items-center justify-center font-black text-sm bg-blue-500/15 border-blue-400/30 text-blue-300">
          HG
        </span>
        <h3 className="text-lg font-bold text-white">Haya Group</h3>
        <p className="text-sm text-white/70 leading-relaxed">
          Agriculture, engineering and ranch. Tap to explore.
        </p>
        <span className="inline-block text-xs font-bold uppercase tracking-wider text-blue-300">
          {expanded ? 'Collapse ↑' : 'Explore group ↓'}
        </span>
      </button>

      {expanded && (
        <div className="mt-2 space-y-2">
          <Link
            href="/haya-structures"
            className="flex items-center justify-between px-4 py-3 bg-black/30 border border-sky-400/20 rounded-xl hover:border-sky-400/60 hover:bg-black/40 transition group"
          >
            <div>
              <div className="text-sm font-bold text-white group-hover:text-sky-300 transition">
                Haya Structures
              </div>
              <div className="text-[10px] text-white/60">Civil &amp; Structural Engineering</div>
            </div>
            <span className="text-sky-300 text-xs">→</span>
          </Link>

          <Link
            href="/haya-feeds"
            className="flex items-center justify-between px-4 py-3 bg-black/30 border border-emerald-400/20 rounded-xl hover:border-emerald-400/60 hover:bg-black/40 transition group"
          >
            <div>
              <div className="text-sm font-bold text-white group-hover:text-emerald-300 transition">
                Haya Feeds
              </div>
              <div className="text-[10px] text-white/60">Agriculture &amp; Animal Feeds</div>
            </div>
            <span className="text-emerald-300 text-xs">→</span>
          </Link>

          <Link
            href="/meraki-ranch"
            className="flex items-center justify-between px-4 py-3 bg-black/30 border border-amber-400/20 rounded-xl hover:border-amber-400/60 hover:bg-black/40 transition group"
          >
            <div>
              <div className="text-sm font-bold text-white group-hover:text-amber-300 transition">
                Meraki Ranch
              </div>
              <div className="text-[10px] text-white/60">Ranch &amp; Lifestyle</div>
            </div>
            <span className="text-amber-300 text-xs">→</span>
          </Link>
        </div>
      )}
    </div>
  );
}

const WATCHLIST: { symbol: string; label: string; decimals: number }[] = [
  { symbol: 'EUR/USD', label: 'EUR/USD', decimals: 4 },
  { symbol: 'XAU/USD', label: 'Gold XAU/USD', decimals: 2 },
  { symbol: 'EUR/GBP', label: 'EUR/GBP', decimals: 4 },
  { symbol: 'USD/JPY', label: 'USD/JPY', decimals: 2 },
];

export default function HubClient({ userProfile }: { userProfile: UserProfile }) {
  const [prices, setPrices] = useState<Record<string, string | null>>({});
  const [feedState, setFeedState] = useState<'loading' | 'live' | 'down'>('loading');

  useEffect(() => {
    let cancelled = false;

    const fetchMarketData = async () => {
      try {
        const res = await fetch('/api/market');
        const data = await res.json();
        if (cancelled) return;
        if (res.ok && data.prices) {
          setPrices(data.prices);
          setFeedState('live');
        } else {
          setFeedState('down');
        }
      } catch {
        if (!cancelled) setFeedState('down');
      }
    };

    fetchMarketData();
    const interval = setInterval(fetchMarketData, 30000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  const clientId = userProfile?.clientNumber
    ? `RG-${String(userProfile.clientNumber).padStart(3, '0')}`
    : null;

  const displayUsername = userProfile?.username
    ? `@${userProfile.username}`
    : userProfile?.name
      ? `@${userProfile.name.toLowerCase().replace(/\s+/g, '_')}`
      : null;

  const firstName = userProfile?.name?.split(' ')[0] ?? null;

  return (
    <div
      className="min-h-screen text-slate-50 overflow-x-hidden"
      style={{ backgroundColor: HUB_COLORS[0] }}
    >
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-slate-900 bg-slate-950/85 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-6 py-3 flex items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400 hover:text-cyan-400 transition"
          >
            &larr; Back to Home
          </Link>

          <span className="text-xl sm:text-2xl font-black tracking-tight bg-gradient-to-r from-blue-400 via-indigo-400 to-purple-400 bg-clip-text text-transparent">
            RUTTA.COM
          </span>

          {userProfile ? (
            <Link
              href="/settings"
              title="Open settings"
              className="flex items-center gap-3 group"
            >
              <div className="hidden sm:block text-right leading-tight">
                <div className="text-xs font-bold text-slate-200 group-hover:text-cyan-300 transition">
                  {displayUsername}
                </div>
                {clientId && (
                  <div className="text-[11px] font-bold text-blue-400">{clientId}</div>
                )}
              </div>
              <div className="relative w-10 h-10 rounded-full overflow-hidden border-2 border-cyan-500/60 shadow-lg shadow-cyan-500/20">
                {userProfile.image ? (
                  <Image
                    src={userProfile.image}
                    alt={userProfile.name ?? 'User'}
                    fill
                    className="object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-cyan-600 flex items-center justify-center text-white font-bold">
                    {userProfile.name?.[0]?.toUpperCase() ?? 'U'}
                  </div>
                )}
              </div>
            </Link>
          ) : (
            <Link
              href="/login"
              className="text-xs font-bold px-3 py-1 rounded-full bg-cyan-500 hover:bg-cyan-400 text-slate-950 transition"
            >
              Sign In
            </Link>
          )}
        </div>
      </header>

      <main>
        {/* Welcome */}
        <Slide compact from={HUB_COLORS[0]} to={HUB_COLORS[1]}>
          <div className="text-center space-y-4 max-w-3xl mx-auto">
            {firstName && (
              <span className="inline-block px-3.5 py-1 text-xs font-bold uppercase tracking-widest bg-blue-950 text-blue-300 border border-blue-800 rounded-full">
                Welcome back, {firstName}
              </span>
            )}
            <h1 className="text-4xl sm:text-6xl font-black tracking-tight text-white leading-[1.08]">
              Engineering, Apparel &amp;{' '}
              <span className="bg-gradient-to-r from-blue-400 via-indigo-300 to-purple-300 bg-clip-text text-transparent">
                Visual Art
              </span>
            </h1>
            <p className="text-white/75 text-sm sm:text-base leading-relaxed">
              Welcome to the central portal, showcasing specialized work across civil &amp;
              structural engineering, cloud development, modern fashion, and visual art galleries.
            </p>
          </div>
        </Slide>

        {/* Businesses */}
        <Slide id="businesses" compact from={HUB_COLORS[1]} to={HUB_COLORS[2]}>
          <SlideHeading label="Our businesses" title="Choose where to go" accent="text-blue-300" />

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 items-start">
            <HayaGroupCard />

            <Link href="/cloudmore-collections" className="group flex flex-col">
              <div
                className={`${card} h-full text-left space-y-3 border transition group-hover:border-purple-400/50 group-hover:-translate-y-1`}
              >
                <span className="w-12 h-12 rounded-xl border flex items-center justify-center font-black text-sm bg-purple-500/15 border-purple-400/30 text-purple-300">
                  CM
                </span>
                <h3 className="text-lg font-bold text-white">CloudMore Collections</h3>
                <p className="text-sm text-white/70 leading-relaxed">
                  Apparel, curated clothing drops, accessories, and fashion consignments.
                </p>
                <span className="inline-block text-xs font-bold uppercase tracking-wider text-purple-300">
                  Explore collections &rarr;
                </span>
              </div>
            </Link>

            <Link href="/mr-universe" className="group flex flex-col">
              <div
                className={`${card} h-full text-left space-y-3 border transition group-hover:border-amber-400/50 group-hover:-translate-y-1`}
              >
                <span className="w-12 h-12 rounded-xl border flex items-center justify-center font-black text-xs bg-amber-500/15 border-amber-400/30 text-amber-300">
                  Mr.U
                </span>
                <h3 className="text-lg font-bold text-white">Mr.Universe</h3>
                <p className="text-sm text-white/70 leading-relaxed">
                  CloudMore streaming, cloud engineering pipelines, and FX alert workflows.
                </p>
                <span className="inline-block text-xs font-bold uppercase tracking-wider text-amber-300">
                  Open Mr.Universe &rarr;
                </span>
              </div>
            </Link>

            <Link href="/art-for-you" className="group flex flex-col">
              <div
                className={`${card} h-full text-left space-y-3 border transition group-hover:border-emerald-400/50 group-hover:-translate-y-1`}
              >
                <span className="w-12 h-12 rounded-xl border flex items-center justify-center font-black text-xs bg-emerald-500/15 border-emerald-400/30 text-emerald-300">
                  @4u
                </span>
                <h3 className="text-lg font-bold text-white">Art4U</h3>
                <p className="text-sm text-white/70 leading-relaxed">
                  Creative design portfolios, modern digital galleries, and storytelling.
                </p>
                <span className="inline-block text-xs font-bold uppercase tracking-wider text-emerald-300">
                  Open Art for You &rarr;
                </span>
              </div>
            </Link>
          </div>
        </Slide>

        {/* Forex watchlist */}
        <Slide id="markets" compact from={HUB_COLORS[2]} to={HUB_COLORS[3]}>
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-5 gap-2">
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-full bg-blue-400 animate-pulse" />
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                Forex Watchlist
              </h2>
            </div>
            <span
              className={`text-xs font-medium px-2.5 py-1 rounded-full border flex items-center gap-1.5 ${
                feedState === 'down'
                  ? 'text-rose-300 bg-rose-500/10 border-rose-500/20'
                  : 'text-emerald-300 bg-emerald-500/10 border-emerald-500/20'
              }`}
            >
              {feedState !== 'down' && (
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
              )}
              {feedState === 'live' && 'Live feed active'}
              {feedState === 'loading' && 'Connecting...'}
              {feedState === 'down' && 'Feed unavailable'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {WATCHLIST.map(({ symbol, label, decimals }) => {
              const raw = prices[symbol];
              const shown = raw
                ? parseFloat(raw).toFixed(decimals)
                : feedState === 'loading'
                  ? 'Loading...'
                  : '—';
              return (
                <div
                  key={symbol}
                  className="rounded-xl bg-black/25 border border-white/10 backdrop-blur-sm p-4 shadow-lg"
                >
                  <span className="text-[11px] font-bold text-white/60 block tracking-wide">
                    {label}
                  </span>
                  <span className="text-xl font-mono font-bold text-white">{shown}</span>
                </div>
              );
            })}
          </div>

          {userProfile && (
            <div className="border-t border-white/10 mt-10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
              <SessionTimer />
              <div className="flex items-center gap-3">
                <Link
                  href="/settings"
                  className="px-5 py-2 bg-white/10 hover:bg-white/15 border border-white/10 hover:border-cyan-400/50 rounded-xl text-sm font-semibold text-slate-100 hover:text-cyan-300 transition"
                >
                  ⚙ Settings
                </Link>
                <button
                  onClick={() => {
                    localStorage.removeItem('rg_session_start');
                    signOut({ callbackUrl: '/' });
                  }}
                  className="px-5 py-2 bg-red-950/30 hover:bg-red-900/40 border border-red-900/50 hover:border-red-500/50 rounded-xl text-sm font-semibold text-red-400 hover:text-red-300 transition"
                >
                  ⏻ Sign Out
                </button>
              </div>
            </div>
          )}
        </Slide>
      </main>

      <SiteFooter name="RUTTA.COM Central Portal" background={HUB_COLORS[3]} />
    </div>
  );
}
