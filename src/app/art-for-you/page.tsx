'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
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

const PAGE_SIZE = 3;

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
    title: 'Music #1 — Visual Cut',
    kind: 'video',
    role: 'Directed • Shot • Edited',
    year: 'Since 2020',
    summary: 'Performance framing and edit pacing from the music archive.',
    youtubeUrl: 'https://www.youtube.com/',
    aspectRatio: '16:9',
    accentTag: 'YouTube',
  },
  {
    id: 'mv-2',
    title: 'Music #2 — Session Reel',
    kind: 'video',
    role: 'Shot • Edited',
    year: 'Archive',
    summary: 'Fast-turnaround visual study built for artists and releases.',
    youtubeUrl: 'https://www.youtube.com/',
    aspectRatio: '16:9',
    accentTag: 'YouTube',
  },
  {
    id: 'mv-3',
    title: 'Music #3 — Director Cut',
    kind: 'video',
    role: 'Directed • Edited',
    year: 'Archive',
    summary: 'Lighting, transition rhythm, and frame composition.',
    youtubeUrl: 'https://www.youtube.com/',
    aspectRatio: '16:9',
    accentTag: 'YouTube',
  },
  {
    id: 'series-ep1',
    title: 'Original Series — Featured Episode',
    kind: 'series',
    role: 'Writer • Director • Editor',
    year: '3 Eps Produced',
    summary: 'Three episodes produced in total; open the episode on YouTube or read the script.',
    scriptText: 'INT. STUDIO - NIGHT\nScene beats, camera blocking, and dialogue notes.',
    youtubeUrl: 'https://www.youtube.com/',
    aspectRatio: '16:9',
    accentTag: 'Series + Script',
  },
  {
    id: 'still-1',
    title: 'Still #1 — Location Study',
    kind: 'stills',
    role: 'Mobile Photographer',
    year: 'Archive',
    summary: 'Phone-captured still focused on light, contrast, and framing.',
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
  const [activeToggle, setActiveToggle] = useState<MediaKind | null>('video');
  const [pageByKind, setPageByKind] = useState<Record<MediaKind, number>>({
    video: 1,
    series: 1,
    stills: 1,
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
      series: items.filter((i) => i.kind === 'series'),
      stills: items.filter((i) => i.kind === 'stills'),
    }),
    [items]
  );

  const toggleCategory = (kind: MediaKind) => {
    setActiveToggle((prev) => (prev === kind ? null : kind));
  };

  const activeList = activeToggle ? grouped[activeToggle] : [];
  const currentPage = activeToggle ? pageByKind[activeToggle] : 1;
  const totalPages = Math.max(1, Math.ceil(activeList.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const visibleSlides = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return activeList.slice(start, start + PAGE_SIZE);
  }, [activeList, safePage]);

  const setKindPage = (kind: MediaKind, nextPage: number) => {
    setPageByKind((prev) => ({ ...prev, [kind]: nextPage }));
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#020617] text-slate-100 overflow-x-hidden">
      <SiteHeader
        initials="RM"
        nameFirst="Art4U"
        nameSecond="Ruta Made It"
        accent="amber"
        backHref="/"
        backLabel="Home"
      />

      <main
        className="flex-1 px-4 sm:px-6 py-10"
        style={{
          background:
            'radial-gradient(circle at top, rgba(245, 158, 11, 0.16), transparent 45%), linear-gradient(to bottom, #020617, #1e1b4b, #312e81)',
        }}
      >
        <div className="max-w-5xl mx-auto space-y-10 text-center">
          {/* 1. Centered Description & Socials */}
          <section className="max-w-2xl mx-auto space-y-4">
            <p className="text-xs font-extrabold uppercase tracking-widest text-amber-300">
              Ruta Made It &bull; Art4U
            </p>
            <h1 className="text-4xl sm:text-5xl font-black text-white">Art4U</h1>
            <p className="text-sm sm:text-base text-white/80 leading-relaxed">
              Visual direction, music videos, narrative series work, and mobile photography stills—built
              for artists, stories, and screens.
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
              <Link
                href="/admin/art-for-you"
                className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-bold transition"
              >
                Admin
              </Link>
            </div>
          </section>

          {/* 2. All Works + 3 Clickable Toggles */}
          <section className="space-y-5">
            <div className="space-y-3">
              <h2 className="text-xl sm:text-2xl font-black text-amber-300">All Works</h2>
              <div className="flex flex-wrap items-center justify-center gap-3">
                {(
                  [
                    ['video', 'Music & Videos'],
                    ['series', 'Series'],
                    ['stills', 'Stills'],
                  ] as const
                ).map(([kind, label]) => {
                  const isOpen = activeToggle === kind;
                  return (
                    <button
                      key={kind}
                      type="button"
                      onClick={() => toggleCategory(kind)}
                      aria-expanded={isOpen}
                      className={`px-5 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold border transition cursor-pointer ${
                        isOpen
                          ? 'bg-amber-400 text-slate-950 border-amber-300'
                          : 'bg-black/40 text-white border-white/15 hover:border-amber-400/60'
                      }`}
                    >
                      {label} {isOpen ? '↑' : '↓'}
                    </button>
                  );
                })}
              </div>
            </div>

            {activeToggle && (
              <div className="rounded-2xl bg-black/35 border border-white/15 p-4 sm:p-5 space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start text-center">
                  {visibleSlides.map((item, idx) => {
                    const slideNum = (safePage - 1) * PAGE_SIZE + idx + 1;
                    const thumb = item.imageUrl || getYouTubeThumb(item.youtubeUrl);
                    const scriptOpen = openScriptId === item.id;

                    return (
                      <article
                        key={item.id}
                        className="rounded-xl bg-slate-950/75 border border-white/10 overflow-hidden flex flex-col"
                      >
                        {item.youtubeUrl && activeToggle !== 'stills' ? (
                          <a
                            href={item.youtubeUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="group block aspect-video w-full bg-slate-900 overflow-hidden"
                          >
                            {thumb && (
                              <img
                                src={thumb}
                                alt={item.title}
                                className="w-full h-full object-cover group-hover:scale-[1.03] transition"
                              />
                            )}
                          </a>
                        ) : (
                          <div
                            className={`w-full bg-slate-900 overflow-hidden ${
                              item.aspectRatio === '9:16' ? 'aspect-[9/16]' : 'aspect-[3/4]'
                            }`}
                          >
                            {thumb && (
                              <img
                                src={thumb}
                                alt={item.title}
                                className="w-full h-full object-cover"
                              />
                            )}
                          </div>
                        )}

                        <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
                          <div className="space-y-1">
                            <span className="text-[10px] font-extrabold uppercase tracking-widest text-amber-300">
                              Slide #{slideNum} &bull; {item.accentTag}
                            </span>
                            <h3 className="text-sm font-black text-white">{item.title}</h3>
                            <p className="text-xs text-white/75">{item.summary}</p>
                            {item.location && (
                              <p className="text-[11px] text-amber-200">
                                Location: {item.location}
                              </p>
                            )}
                            {item.taggedPeople && item.taggedPeople.length > 0 && (
                              <p className="text-[11px] text-white/65">
                                Tagged: {item.taggedPeople.join(', ')}
                              </p>
                            )}
                          </div>

                          <div className="pt-2 flex flex-wrap items-center justify-center gap-2">
                            {item.youtubeUrl && activeToggle !== 'stills' && (
                              <a
                                href={item.youtubeUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="px-3 py-1.5 rounded-lg bg-amber-400 text-slate-950 text-[11px] font-extrabold"
                              >
                                Watch on YouTube &rarr;
                              </a>
                            )}
                            {activeToggle === 'series' && (
                              <button
                                type="button"
                                onClick={() => setOpenScriptId(scriptOpen ? null : item.id)}
                                className="px-3 py-1.5 rounded-lg bg-white/10 border border-white/15 text-[11px] font-bold text-amber-200 cursor-pointer"
                              >
                                {scriptOpen ? 'Hide Script' : 'Script'}
                              </button>
                            )}
                          </div>

                          {scriptOpen && (
                            <pre className="mt-2 rounded-lg bg-black/50 border border-white/10 p-2.5 text-[11px] text-white/85 whitespace-pre-wrap font-mono text-left">
                              {item.scriptText || 'No script uploaded yet.'}
                            </pre>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>

                {totalPages > 1 && (
                  <div className="flex items-center justify-center gap-2">
                    <button
                      type="button"
                      disabled={safePage <= 1}
                      onClick={() => setKindPage(activeToggle, Math.max(1, safePage - 1))}
                      className="px-3 py-1 rounded-lg bg-slate-950 border border-white/15 text-xs font-bold disabled:opacity-40 cursor-pointer"
                    >
                      Prev Slide
                    </button>
                    <span className="text-xs font-bold text-amber-300">
                      Page {safePage} / {totalPages}
                    </span>
                    <button
                      type="button"
                      disabled={safePage >= totalPages}
                      onClick={() => setKindPage(activeToggle, Math.min(totalPages, safePage + 1))}
                      className="px-3 py-1 rounded-lg bg-slate-950 border border-white/15 text-xs font-bold disabled:opacity-40 cursor-pointer"
                    >
                      Next Slide
                    </button>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* 3. Centered Story at the Bottom */}
          <section className="max-w-2xl mx-auto rounded-2xl bg-black/35 border border-white/15 p-6 space-y-3">
            <h2 className="text-lg font-black text-amber-300">The Story — Ruta Made It (Art4U)</h2>
            <p className="text-sm text-white/80 leading-relaxed">
              I&apos;ve been active in this craft since 2020. Along the way I shifted names
              casually while learning, shooting, writing, and editing through real projects—now
              settled under <strong className="text-white">Ruta Made It</strong> and{' '}
              <strong className="text-white">Art4U</strong>.
            </p>
          </section>
        </div>
      </main>

      <SiteFooter name="Art4U • Ruta Made It" background="#312e81" />
    </div>
  );
}
