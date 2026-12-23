'use client';

import { useEffect, useMemo, useState } from 'react';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';

type MediaKind = 'all' | 'video' | 'series' | 'stills';

type PortfolioItem = {
  id: string;
  title: string;
  kind: Exclude<MediaKind, 'all'>;
  role: string;
  year: string;
  summary: string;
  youtubeUrl?: string;
  imageUrl?: string;
  accentTag: string;
};

const STORAGE_KEY = 'art_for_you_portfolio_v1';

const INSTAGRAM_URL =
  process.env.NEXT_PUBLIC_RUTA_INSTAGRAM_URL || 'https://www.instagram.com/';
const TIKTOK_URL =
  process.env.NEXT_PUBLIC_RUTA_TIKTOK_URL || 'https://www.tiktok.com/';
const YOUTUBE_URL =
  process.env.NEXT_PUBLIC_RUTA_YOUTUBE_URL || 'https://www.youtube.com/';

const DEFAULT_ITEMS: PortfolioItem[] = [
  {
    id: 'series-ep-1-3',
    title: 'Original Series — Episodes 1–3',
    kind: 'series',
    role: 'Writer • Director • DP • Editor',
    year: 'Active Cut',
    summary:
      'Written, shot, directed, and cut as a three-episode run—proof of pacing, narrative framing, and hands-on post-production.',
    accentTag: '3 Episodes Produced',
  },
  {
    id: 'music-visuals-2020',
    title: 'Music Production & Visuals Archive',
    kind: 'video',
    role: 'Videographer & Editor',
    year: 'Since 2020',
    summary:
      'Performance visuals, cuts, and transitions built inside the music scene—turning tight budgets and fast turnarounds into watchable frames.',
    accentTag: 'Since 2020',
  },
  {
    id: 'mobile-stills-01',
    title: 'Phone-Frame Stills & Location Studies',
    kind: 'stills',
    role: 'Mobile Photographer',
    year: 'Current',
    summary:
      'Candid portraits, shadow studies, and scouting frames captured straight on mobile while keeping the lens sharp between shoots.',
    accentTag: 'Mobile Stills',
  },
];

function toYouTubeEmbedUrl(raw?: string): string | null {
  if (!raw?.trim()) return null;
  try {
    const url = new URL(raw.trim());
    if (url.hostname.includes('youtu.be')) {
      const id = url.pathname.replace('/', '');
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
    if (url.pathname.includes('/shorts/')) {
      const id = url.pathname.split('/shorts/')[1]?.split('/')[0];
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
    const v = url.searchParams.get('v');
    if (v) return `https://www.youtube.com/embed/${v}`;
    if (url.pathname.includes('/embed/')) return raw.trim();
  } catch {
    return null;
  }
  return null;
}

export default function ArtForYouPage() {
  const [filter, setFilter] = useState<MediaKind>('all');
  const [items, setItems] = useState<PortfolioItem[]>(DEFAULT_ITEMS);
  const [activeReelId, setActiveReelId] = useState<string>(DEFAULT_ITEMS[0].id);

  // Quick composer so you can drop new YouTube links or mobile stills directly into the gallery
  const [showAddForm, setShowAddForm] = useState(false);
  const [title, setTitle] = useState('');
  const [kind, setKind] = useState<Exclude<MediaKind, 'all'>>('video');
  const [role, setRole] = useState('Directed & Edited');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [summary, setSummary] = useState('');

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as PortfolioItem[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          setItems(parsed);
          setActiveReelId(parsed[0].id);
        }
      }
    } catch {
      // Keep defaults
    }
  }, []);

  const filteredItems = useMemo(() => {
    if (filter === 'all') return items;
    return items.filter((item) => item.kind === filter);
  }, [items, filter]);

  const activeItem = useMemo(
    () => items.find((item) => item.id === activeReelId) ?? items[0],
    [items, activeReelId]
  );

  const embedUrl = useMemo(() => toYouTubeEmbedUrl(activeItem?.youtubeUrl), [activeItem]);

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const nextItem: PortfolioItem = {
      id: `afy-${Date.now()}`,
      title: title.trim(),
      kind,
      role: role.trim() || 'Visual Artist',
      year: '2026',
      summary:
        summary.trim() ||
        'Visual cut / still logged under Art for You by Ruta Made It.',
      youtubeUrl: youtubeUrl.trim() || undefined,
      imageUrl: imageUrl.trim() || undefined,
      accentTag: kind === 'series' ? 'Series' : kind === 'stills' ? 'Mobile Still' : 'Video',
    };
    const next = [nextItem, ...items];
    setItems(next);
    setActiveReelId(nextItem.id);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    setTitle('');
    setYoutubeUrl('');
    setImageUrl('');
    setSummary('');
    setShowAddForm(false);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#020617] text-slate-100 overflow-x-hidden">
      <SiteHeader
        initials="RM"
        nameFirst="Art for You"
        nameSecond="Ruta Made It"
        accent="amber"
        backHref="/"
        backLabel="Home"
      />

      <main
        className="flex-1 px-4 sm:px-6 py-10"
        style={{
          background:
            'radial-gradient(circle at top, rgba(245, 158, 11, 0.14), transparent 42%), linear-gradient(to bottom, #020617, #1e1b4b, #312e81)',
        }}
      >
        <div className="max-w-5xl mx-auto space-y-10 text-center">
          {/* Centered Artist Hero & Story */}
          <section className="space-y-4 max-w-3xl mx-auto">
            <p className="inline-flex items-center px-3.5 py-1 rounded-full bg-amber-400/15 border border-amber-400/35 text-amber-300 text-xs font-extrabold uppercase tracking-widest">
              Ruta Made It &bull; Visual Portfolio
            </p>
            <h1 className="text-4xl sm:text-6xl font-black tracking-tight text-white">
              Art for <span className="text-amber-400">You</span>
            </h1>
            <p className="text-sm sm:text-base text-white/85 leading-relaxed">
              I&apos;m a visual artist rooted in music production since 2020—writing, directing,
              shooting, and editing videos, plus capturing mobile photography stills on the move.
              My original series has three episodes produced so far, and this space is my living
              reel while I keep building rather than sitting still.
            </p>

            {/* Social Toggles */}
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
              <a
                href={INSTAGRAM_URL}
                target="_blank"
                rel="noreferrer"
                className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold transition"
              >
                Instagram &rarr;
              </a>
              <a
                href={TIKTOK_URL}
                target="_blank"
                rel="noreferrer"
                className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-bold transition"
              >
                TikTok
              </a>
              <a
                href={YOUTUBE_URL}
                target="_blank"
                rel="noreferrer"
                className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-bold transition"
              >
                YouTube Channel
              </a>
              <button
                type="button"
                onClick={() => setShowAddForm((prev) => !prev)}
                className="px-4 py-2 rounded-xl bg-black/40 hover:bg-black/60 border border-amber-400/40 text-amber-200 text-xs font-extrabold cursor-pointer transition"
              >
                {showAddForm ? 'Close Link Drop' : '+ Add YouTube / Still'}
              </button>
            </div>
          </section>

          {/* Optional Quick Drop Form */}
          {showAddForm && (
            <form
              onSubmit={handleAddItem}
              className="max-w-2xl mx-auto rounded-2xl bg-black/45 border border-white/15 p-5 space-y-3 text-left"
            >
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Title (e.g. Episode 2 Cut)"
                  className="rounded-xl bg-slate-950/80 border border-white/15 px-3 py-2 text-xs text-white"
                />
                <select
                  value={kind}
                  onChange={(e) => setKind(e.target.value as Exclude<MediaKind, 'all'>)}
                  className="rounded-xl bg-slate-950/80 border border-white/15 px-3 py-2 text-xs text-white"
                >
                  <option value="video">Music / Video</option>
                  <option value="series">Series (3 Eps)</option>
                  <option value="stills">Mobile Stills</option>
                </select>
                <input
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  placeholder="Role (Shot & Edited)"
                  className="rounded-xl bg-slate-950/80 border border-white/15 px-3 py-2 text-xs text-white"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  value={youtubeUrl}
                  onChange={(e) => setYoutubeUrl(e.target.value)}
                  placeholder="YouTube URL (optional)"
                  className="rounded-xl bg-slate-950/80 border border-white/15 px-3 py-2 text-xs text-white"
                />
                <input
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="Still image URL (optional)"
                  className="rounded-xl bg-slate-950/80 border border-white/15 px-3 py-2 text-xs text-white"
                />
              </div>
              <textarea
                rows={2}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Short note on the shoot or concept..."
                className="w-full rounded-xl bg-slate-950/80 border border-white/15 px-3 py-2 text-xs text-white"
              />
              <button
                type="submit"
                className="w-full rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 py-2.5 text-xs font-extrabold cursor-pointer"
              >
                Save to Art for You Gallery
              </button>
            </form>
          )}

          {/* Featured Showreel Stage */}
          {activeItem && (
            <section className="max-w-3xl mx-auto rounded-3xl bg-black/40 border border-white/15 p-4 sm:p-6 space-y-4">
              <div className="aspect-video w-full rounded-2xl overflow-hidden bg-slate-950 border border-white/10 flex items-center justify-center">
                {embedUrl ? (
                  <iframe
                    title={activeItem.title}
                    src={embedUrl}
                    className="w-full h-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                ) : activeItem.imageUrl ? (
                  <img
                    src={activeItem.imageUrl}
                    alt={activeItem.title}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="px-6 space-y-2">
                    <p className="text-xs font-extrabold uppercase tracking-widest text-amber-300">
                      {activeItem.accentTag}
                    </p>
                    <h2 className="text-xl sm:text-2xl font-black text-white">
                      {activeItem.title}
                    </h2>
                    <p className="text-xs text-white/70 max-w-md mx-auto">
                      Drop a YouTube link on any card—or click &ldquo;+ Add YouTube / Still&rdquo;—to
                      embed playback right here.
                    </p>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 text-left">
                <div>
                  <h2 className="text-base font-black text-white">{activeItem.title}</h2>
                  <p className="text-xs text-amber-200/85">
                    {activeItem.role} &bull; {activeItem.year}
                  </p>
                </div>
                {activeItem.youtubeUrl && (
                  <a
                    href={activeItem.youtubeUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="px-4 py-2 rounded-xl bg-amber-400 text-slate-950 text-xs font-extrabold"
                  >
                    Open on YouTube &rarr;
                  </a>
                )}
              </div>
            </section>
          )}

          {/* Filter Pills */}
          <div className="flex flex-wrap items-center justify-center gap-2">
            {(
              [
                ['all', 'All Work'],
                ['video', 'Music & Video'],
                ['series', 'Series (3 Eps)'],
                ['stills', 'Mobile Stills'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`px-4 py-1.5 rounded-full text-xs font-extrabold border cursor-pointer transition ${
                  filter === key
                    ? 'bg-amber-400 text-slate-950 border-amber-300'
                    : 'bg-black/35 text-white/85 border-white/15 hover:border-amber-400/50'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Centered Gallery Grid */}
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-center">
            {filteredItems.map((item) => {
              const selected = item.id === activeItem?.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveReelId(item.id)}
                  className={`rounded-2xl p-5 border flex flex-col items-center justify-between gap-3 transition cursor-pointer ${
                    selected
                      ? 'bg-amber-400/15 border-amber-400'
                      : 'bg-black/35 border-white/15 hover:border-amber-400/60'
                  }`}
                >
                  <span className="text-[10px] font-extrabold uppercase tracking-widest text-amber-300">
                    {item.accentTag}
                  </span>
                  <div className="space-y-1.5">
                    <h3 className="text-base font-black text-white">{item.title}</h3>
                    <p className="text-xs text-white/75 leading-relaxed">{item.summary}</p>
                  </div>
                  <span className="text-[11px] font-bold text-amber-200">
                    {item.role} &bull; Load in Reel
                  </span>
                </button>
              );
            })}
          </section>
        </div>
      </main>

      <SiteFooter name="Art for You • Ruta Made It" background="#312e81" />
    </div>
  );
}
