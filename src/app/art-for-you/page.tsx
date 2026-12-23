'use client';

import { useEffect, useMemo, useState } from 'react';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';

type MediaKind = 'video' | 'series' | 'stills';

type PortfolioItem = {
  id: string;
  title: string;
  kind: MediaKind;
  role: string;
  year: string;
  summary: string;
  scriptText?: string | null;
  location?: string | null;
  taggedPeople?: string[];
  youtubeUrl?: string | null;
  imageUrl?: string | null;
  aspectRatio?: '16:9' | '9:16' | '3:4' | string;
  accentTag: string;
};

const SOCIAL_LINKS = [
  {
    label: 'Instagram',
    href: process.env.NEXT_PUBLIC_RUTA_INSTAGRAM_URL || 'https://www.instagram.com/',
  },
  {
    label: 'TikTok',
    href: process.env.NEXT_PUBLIC_RUTA_TIKTOK_URL || 'https://www.tiktok.com/',
  },
  {
    label: 'YouTube',
    href: process.env.NEXT_PUBLIC_RUTA_YOUTUBE_URL || 'https://www.youtube.com/',
  },
];

const FALLBACK_ITEMS: PortfolioItem[] = [
  {
    id: 'mv-1',
    title: 'Music Visual Cut — Session Archive',
    kind: 'video',
    role: 'Directed • Shot • Edited',
    year: 'Since 2020',
    summary: 'Performance framing and edit pacing from music production work.',
    youtubeUrl: 'https://www.youtube.com/',
    aspectRatio: '16:9',
    accentTag: 'YouTube 16:9',
  },
  {
    id: 'series-ep1',
    title: 'Series — Single Featured Episode',
    kind: 'series',
    role: 'Writer • Director • Editor',
    year: '3 Eps Produced',
    summary: 'Three episodes produced in total; single public episode linked with script notes.',
    scriptText: 'INT. STUDIO - NIGHT\nScene beats, camera blocking, and dialogue notes.',
    youtubeUrl: 'https://www.youtube.com/',
    aspectRatio: '16:9',
    accentTag: 'Episode + Script',
  },
  {
    id: 'still-1',
    title: 'Nairobi Dusk Study',
    kind: 'stills',
    role: 'Mobile Photographer',
    year: 'Archive',
    summary: 'Phone-captured frame focused on shadow falloff and street texture.',
    location: 'Nairobi, Kenya',
    taggedPeople: ['@rutamadeit'],
    aspectRatio: '3:4',
    accentTag: '3:4 Still',
  },
];

function getYouTubeThumb(url?: string | null): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url.trim());
    let id = '';
    if (parsed.hostname.includes('youtu.be')) {
      id = parsed.pathname.replace('/', '');
    } else if (parsed.pathname.includes('/shorts/')) {
      id = parsed.pathname.split('/shorts/')[1]?.split('/')[0] ?? '';
    } else {
      id = parsed.searchParams.get('v') ?? '';
    }
    return id ? `https://img.youtube.com/vi/${id}/hqdefault.jpg` : null;
  } catch {
    return null;
  }
}

export default function ArtForYouPage() {
  const [items, setItems] = useState<PortfolioItem[]>(FALLBACK_ITEMS);
  const [openSections, setOpenSections] = useState<Record<MediaKind, boolean>>({
    video: true,
    series: true,
    stills: true,
  });
  const [openScriptId, setOpenScriptId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/art-for-you', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (active && Array.isArray(data?.items) && data.items.length > 0) {
          setItems(data.items);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const grouped = useMemo(
    () => ({
      video: items.filter((i) => i.kind === 'video'),
      series: items.filter((i) => i.kind === 'series').slice(0, 1),
      stills: items.filter((i) => i.kind === 'stills'),
    }),
    [items]
  );

  const toggleSection = (key: MediaKind) =>
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));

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
        <div className="max-w-5xl mx-auto space-y-8 text-center">
          {/* Centered Intro + Direct Social Links */}
          <section className="space-y-4 max-w-2xl mx-auto">
            <p className="text-xs font-extrabold uppercase tracking-widest text-amber-300">
              Ruta Made It &bull; Visual Portfolio
            </p>
            <h1 className="text-4xl sm:text-5xl font-black text-white">Art for You</h1>
            <p className="text-sm text-white/80 leading-relaxed">
              Music video production since 2020, a 3-episode series, and phone-shot stills—kept in
              motion between shoots.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
              {SOCIAL_LINKS.map((link) => (
                <a
                  key={link.label}
                  href={link.href}
                  target="_blank"
                  rel="noreferrer"
                  className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold transition"
                >
                  {link.label} &rarr;
                </a>
              ))}
            </div>
          </section>

          {/* All Works Header + Category Toggles */}
          <section className="space-y-5 text-left">
            <div className="text-center border-y border-white/15 py-3">
              <h2 className="text-xl sm:text-2xl font-black tracking-wide text-amber-300">
                All Works
              </h2>
            </div>

            {/* Music & Videos Toggle */}
            <div className="rounded-2xl bg-black/35 border border-white/15 p-4 space-y-4">
              <button
                type="button"
                onClick={() => toggleSection('video')}
                aria-expanded={openSections.video}
                className="w-full flex items-center justify-between text-left cursor-pointer"
              >
                <span className="text-base font-black text-white">Music &amp; Videos</span>
                <span className="text-xs font-bold text-amber-300">
                  {openSections.video ? 'Hide ↑' : `Open (${grouped.video.length}) ↓`}
                </span>
              </button>
              {openSections.video && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {grouped.video.map((item) => {
                    const thumb = item.imageUrl || getYouTubeThumb(item.youtubeUrl);
                    return (
                      <a
                        key={item.id}
                        href={item.youtubeUrl || '#'}
                        target="_blank"
                        rel="noreferrer"
                        className="group rounded-xl bg-slate-950/70 border border-white/10 hover:border-amber-400 overflow-hidden transition"
                      >
                        <div className="aspect-video w-full bg-slate-900 overflow-hidden">
                          {thumb && (
                            <img
                              src={thumb}
                              alt={item.title}
                              className="w-full h-full object-cover group-hover:scale-[1.02] transition"
                            />
                          )}
                        </div>
                        <div className="p-3.5 space-y-1">
                          <h3 className="text-sm font-black text-white">{item.title}</h3>
                          <p className="text-xs text-white/70">{item.summary}</p>
                          <span className="inline-block text-[11px] font-bold text-amber-300 pt-1">
                            Watch on YouTube &rarr;
                          </span>
                        </div>
                      </a>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Series Toggle (Single Episode + Script) */}
            <div className="rounded-2xl bg-black/35 border border-white/15 p-4 space-y-4">
              <button
                type="button"
                onClick={() => toggleSection('series')}
                aria-expanded={openSections.series}
                className="w-full flex items-center justify-between text-left cursor-pointer"
              >
                <span className="text-base font-black text-white">Series</span>
                <span className="text-xs font-bold text-amber-300">
                  {openSections.series ? 'Hide ↑' : 'Open ↓'}
                </span>
              </button>
              {openSections.series &&
                grouped.series.map((ep) => {
                  const thumb = ep.imageUrl || getYouTubeThumb(ep.youtubeUrl);
                  const scriptOpen = openScriptId === ep.id;
                  return (
                    <div
                      key={ep.id}
                      className="rounded-xl bg-slate-950/70 border border-white/10 overflow-hidden"
                    >
                      <a
                        href={ep.youtubeUrl || '#'}
                        target="_blank"
                        rel="noreferrer"
                        className="block aspect-video w-full bg-slate-900 overflow-hidden"
                      >
                        {thumb && (
                          <img
                            src={thumb}
                            alt={ep.title}
                            className="w-full h-full object-cover"
                          />
                        )}
                      </a>
                      <div className="p-4 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3 className="text-sm font-black text-white">{ep.title}</h3>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => setOpenScriptId(scriptOpen ? null : ep.id)}
                              className="px-3 py-1 rounded-lg bg-white/10 text-xs font-bold text-amber-200 cursor-pointer"
                            >
                              {scriptOpen ? 'Hide Script' : 'Read Script'}
                            </button>
                            {ep.youtubeUrl && (
                              <a
                                href={ep.youtubeUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="px-3 py-1 rounded-lg bg-amber-400 text-slate-950 text-xs font-extrabold"
                              >
                                YouTube &rarr;
                              </a>
                            )}
                          </div>
                        </div>
                        <p className="text-xs text-white/75">{ep.summary}</p>
                        {scriptOpen && (
                          <pre className="mt-2 rounded-lg bg-black/50 border border-white/10 p-3 text-xs text-white/85 whitespace-pre-wrap font-mono">
                            {ep.scriptText || 'No script uploaded yet.'}
                          </pre>
                        )}
                      </div>
                    </div>
                  );
                })}
            </div>

            {/* Stills Toggle (9:16 or 3:4 + Location + Tagged People) */}
            <div className="rounded-2xl bg-black/35 border border-white/15 p-4 space-y-4">
              <button
                type="button"
                onClick={() => toggleSection('stills')}
                aria-expanded={openSections.stills}
                className="w-full flex items-center justify-between text-left cursor-pointer"
              >
                <span className="text-base font-black text-white">Stills</span>
                <span className="text-xs font-bold text-amber-300">
                  {openSections.stills ? 'Hide ↑' : `Open (${grouped.stills.length}) ↓`}
                </span>
              </button>
              {openSections.stills && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-start">
                  {grouped.stills.map((still) => (
                    <article
                      key={still.id}
                      className="rounded-xl bg-slate-950/70 border border-white/10 overflow-hidden"
                    >
                      <div
                        className={`w-full bg-slate-900 overflow-hidden ${
                          still.aspectRatio === '9:16' ? 'aspect-[9/16]' : 'aspect-[3/4]'
                        }`}
                      >
                        {still.imageUrl && (
                          <img
                            src={still.imageUrl}
                            alt={still.title}
                            className="w-full h-full object-cover"
                          />
                        )}
                      </div>
                      <div className="p-3.5 space-y-1.5">
                        <h3 className="text-sm font-black text-white">{still.title}</h3>
                        <p className="text-xs text-white/75">{still.summary}</p>
                        {still.location && (
                          <p className="text-[11px] text-amber-300">Location: {still.location}</p>
                        )}
                        {still.taggedPeople && still.taggedPeople.length > 0 && (
                          <p className="text-[11px] text-white/65">
                            Tagged: {still.taggedPeople.join(', ')}
                          </p>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      </main>

      <SiteFooter name="Art for You • Ruta Made It" background="#312e81" />
    </div>
  );
}
