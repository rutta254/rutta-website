'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { CloudMoMovie, INITIAL_CLOUDMO_MOVIES } from '@/lib/cloudmoData';

type ProgressMap = Record<string, { currentTime: number; duration: number; updatedAt: number }>;

const PROGRESS_KEY = 'cloudmo_watch_progress_v1';
const BOOKMARKS_KEY = 'cloudmo_bookmarks_v1';

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '00:00';
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.floor(sec % 60);
  return h > 0
    ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
    : `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function getYouTubeEmbedUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes('youtu.be')) {
      const id = parsed.pathname.slice(1);
      return id ? `https://www.youtube.com/embed/${id}?autoplay=1` : null;
    }
    if (parsed.hostname.includes('youtube.com')) {
      const id = parsed.searchParams.get('v');
      return id ? `https://www.youtube.com/embed/${id}?autoplay=1` : null;
    }
  } catch {
    return null;
  }
  return null;
}

export default function CloudMoStreamer() {
  const searchParams = useSearchParams();
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const [movies, setMovies] = useState<CloudMoMovie[]>(INITIAL_CLOUDMO_MOVIES);
  const [selectedSlug, setSelectedSlug] = useState<string>(INITIAL_CLOUDMO_MOVIES[0].slug);
  const [playerMode, setPlayerMode] = useState<'movie' | 'trailer'>('movie');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'saved' | 'continue'>('all');
  const [progressMap, setProgressMap] = useState<ProgressMap>({});
  const [bookmarks, setBookmarks] = useState<string[]>([]);
  const [notice, setNotice] = useState('');

  // Load live catalog from /api/cloudmo/movies
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/cloudmo/movies', { cache: 'no-store' });
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled && Array.isArray(data?.movies) && data.movies.length > 0) {
          setMovies(data.movies);
          setSelectedSlug((prev) =>
            data.movies.some((m: CloudMoMovie) => m.slug === prev)
              ? prev
              : data.movies[0].slug
          );
        }
      } catch {
        // Fallback to INITIAL_CLOUDMO_MOVIES
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    try {
      const rawProgress = localStorage.getItem(PROGRESS_KEY);
      if (rawProgress) setProgressMap(JSON.parse(rawProgress));
      const rawBookmarks = localStorage.getItem(BOOKMARKS_KEY);
      if (rawBookmarks) setBookmarks(JSON.parse(rawBookmarks));
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    const movieParam = searchParams.get('movie');
    if (movieParam && movies.some((m) => m.slug === movieParam)) {
      setSelectedSlug(movieParam);
    }
  }, [searchParams, movies]);

  const activeMovie = useMemo(
    () => movies.find((m) => m.slug === selectedSlug) || movies[0],
    [movies, selectedSlug]
  );

  // Switch back to full movie when changing selection (or trailer if no streamUrl)
  useEffect(() => {
    if (activeMovie.streamUrl) {
      setPlayerMode('movie');
    } else if (activeMovie.trailerUrl) {
      setPlayerMode('trailer');
    } else {
      setPlayerMode('movie');
    }
  }, [activeMovie.slug, activeMovie.streamUrl, activeMovie.trailerUrl]);

  const activeProgress = progressMap[activeMovie.slug];
  const activeVideoUrl =
    playerMode === 'trailer' ? activeMovie.trailerUrl : activeMovie.streamUrl;
  const youtubeEmbed = activeVideoUrl ? getYouTubeEmbedUrl(activeVideoUrl) : null;

  const handleSaveProgress = (currentTime: number, duration: number) => {
    if (playerMode === 'trailer') return;
    if (!duration || Number.isNaN(duration)) return;
    setProgressMap((prev) => {
      const next: ProgressMap = {
        ...prev,
        [activeMovie.slug]: { currentTime, duration, updatedAt: Date.now() },
      };
      try {
        localStorage.setItem(PROGRESS_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const handleToggleBookmark = (slug: string) => {
    setBookmarks((prev) => {
      const exists = prev.includes(slug);
      const next = exists ? prev.filter((s) => s !== slug) : [...prev, slug];
      try {
        localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      setNotice(exists ? 'Removed from Saved Movies.' : 'Saved to your CloudMo bookmarks.');
      return next;
    });
  };

  const handleCopyTelegramLink = async (slug: string) => {
    const url = `${window.location.origin}/cloudmo?movie=${slug}`;
    try {
      await navigator.clipboard.writeText(url);
      setNotice('Telegram share link copied! Paste it into your CloudMo channel.');
    } catch {
      setNotice(`Share link: ${url}`);
    }
  };

  const filteredMovies = useMemo(() => {
    return movies.filter((m) => {
      const matchesSearch =
        m.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        m.genre.toLowerCase().includes(searchQuery.toLowerCase());
      if (!matchesSearch) return false;
      if (filterMode === 'saved') return bookmarks.includes(m.slug);
      if (filterMode === 'continue') {
        const p = progressMap[m.slug];
        return Boolean(p && p.currentTime > 5 && p.currentTime < p.duration - 15);
      }
      return true;
    });
  }, [movies, searchQuery, filterMode, bookmarks, progressMap]);

  const suggestedMovies = useMemo(() => {
    return movies
      .filter((m) => m.slug !== activeMovie.slug)
      .sort((a, b) =>
        a.genre === activeMovie.genre ? -1 : b.genre === activeMovie.genre ? 1 : 0
      );
  }, [movies, activeMovie]);

  const isBookmarked = bookmarks.includes(activeMovie.slug);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 rounded-2xl bg-slate-900/90 border border-slate-800 p-4">
        <div className="flex flex-wrap items-center gap-2">
          {(['all', 'continue', 'saved'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setFilterMode(mode)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold capitalize border transition cursor-pointer ${
                filterMode === mode
                  ? 'bg-amber-400 text-slate-950 border-amber-300'
                  : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700'
              }`}
            >
              {mode === 'all'
                ? 'All Movies'
                : mode === 'continue'
                  ? 'Continue Watching'
                  : `Saved (${bookmarks.length})`}
            </button>
          ))}
        </div>

        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search CloudMo library..."
          className="w-full md:w-72 rounded-xl bg-slate-950 border border-slate-800 focus:border-amber-400 focus:outline-none px-3.5 py-2 text-xs text-white"
        />
      </div>

      {notice && (
        <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 px-4 py-2 text-xs text-amber-200">
          {notice}
        </div>
      )}

      <section className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden shadow-2xl">
        <div className="relative bg-black aspect-video w-full">
          {activeVideoUrl ? (
            youtubeEmbed ? (
              <iframe
                key={`${activeMovie.slug}-${playerMode}`}
                src={youtubeEmbed}
                title={`${activeMovie.title} (${playerMode})`}
                allow="autoplay; encrypted-media; picture-in-picture"
                allowFullScreen
                className="w-full h-full border-0"
              />
            ) : (
              <video
                key={`${activeMovie.slug}-${playerMode}`}
                ref={videoRef}
                src={activeVideoUrl}
                poster={activeMovie.posterUrl}
                controls
                autoPlay={playerMode === 'trailer'}
                className="w-full h-full object-contain"
                onLoadedMetadata={(e) => {
                  if (playerMode === 'trailer') return;
                  const vid = e.currentTarget;
                  if (
                    activeProgress &&
                    activeProgress.currentTime > 5 &&
                    activeProgress.currentTime < vid.duration - 10
                  ) {
                    vid.currentTime = activeProgress.currentTime;
                  }
                }}
                onTimeUpdate={(e) => {
                  const vid = e.currentTarget;
                  if (Math.floor(vid.currentTime) % 5 === 0) {
                    handleSaveProgress(vid.currentTime, vid.duration);
                  }
                }}
                onPause={(e) =>
                  handleSaveProgress(e.currentTarget.currentTime, e.currentTarget.duration)
                }
              />
            )
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center space-y-4">
              {activeMovie.posterUrl && (
                <img
                  src={activeMovie.posterUrl}
                  alt={activeMovie.title}
                  className="max-h-52 rounded-xl object-cover border border-slate-800"
                />
              )}
              <p className="text-sm text-slate-300 max-w-md">
                {playerMode === 'trailer'
                  ? 'No trailer has been uploaded for this movie yet.'
                  : 'This movie is hosted externally on TeraBox. Launch the player below to stream via your TeraBox referral link.'}
              </p>
              <a
                href={activeMovie.teraboxUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold transition"
              >
                Watch on TeraBox &rarr;
              </a>
            </div>
          )}
        </div>

        <div className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 font-bold">
                {playerMode === 'trailer' ? 'Trailer Preview' : 'CloudMo Player'}
              </span>
              <span className="text-slate-400">{activeMovie.year}</span>
              <span className="text-slate-600">&bull;</span>
              <span className="text-slate-400">{activeMovie.genre}</span>
              <span className="text-slate-600">&bull;</span>
              <span className="text-slate-400">{activeMovie.duration}</span>
              {playerMode === 'movie' && activeProgress && activeProgress.currentTime > 5 && (
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 text-[11px] font-semibold">
                  Saved at {formatTime(activeProgress.currentTime)}
                </span>
              )}
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-white">{activeMovie.title}</h2>
            <p className="text-xs sm:text-sm text-slate-400">{activeMovie.description}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {activeMovie.trailerUrl && (
              <button
                type="button"
                onClick={() =>
                  setPlayerMode((prev) => (prev === 'trailer' ? 'movie' : 'trailer'))
                }
                className={`px-4 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                  playerMode === 'trailer'
                    ? 'bg-fuchsia-500 text-white border-fuchsia-400'
                    : 'bg-fuchsia-500/15 text-fuchsia-300 border-fuchsia-500/40 hover:bg-fuchsia-500/25'
                }`}
              >
                {playerMode === 'trailer' ? 'Back to Full Movie' : 'Watch Trailer'}
              </button>
            )}

            <button
              type="button"
              onClick={() => handleToggleBookmark(activeMovie.slug)}
              className={`px-4 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                isBookmarked
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                  : 'bg-slate-950 text-slate-200 border-slate-700 hover:border-amber-400'
              }`}
            >
              {isBookmarked ? 'Saved ★' : 'Bookmark ☆'}
            </button>

            <button
              type="button"
              onClick={() => handleCopyTelegramLink(activeMovie.slug)}
              className="px-4 py-2 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/40 text-sky-300 text-xs font-bold transition cursor-pointer"
            >
              Copy Telegram Link
            </button>

            <a
              href={activeMovie.teraboxUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold transition"
            >
              Stream via TeraBox &rarr;
            </a>
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <h3 className="text-sm font-extrabold uppercase tracking-wider text-slate-300">
          {filterMode === 'all'
            ? 'CloudMo Library'
            : filterMode === 'saved'
              ? 'Saved Movies'
              : 'Continue Watching'}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredMovies.map((movie) => {
            const p = progressMap[movie.slug];
            const pct =
              p && p.duration > 0
                ? Math.min(100, Math.round((p.currentTime / p.duration) * 100))
                : 0;
            const isSelected = movie.slug === activeMovie.slug;

            return (
              <div
                key={movie.id}
                onClick={() => {
                  setSelectedSlug(movie.slug);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`group rounded-2xl bg-slate-900 border overflow-hidden cursor-pointer transition ${
                  isSelected
                    ? 'border-amber-400 ring-1 ring-amber-400/30'
                    : 'border-slate-800 hover:border-slate-600'
                }`}
              >
                <div className="relative h-40 overflow-hidden bg-slate-950">
                  {movie.posterUrl ? (
                    <img
                      src={movie.posterUrl}
                      alt={movie.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xs text-slate-500">
                      No Poster
                    </div>
                  )}
                  {movie.trailerUrl && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedSlug(movie.slug);
                        setPlayerMode('trailer');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-lg bg-slate-950/85 hover:bg-fuchsia-500 text-fuchsia-300 hover:text-white border border-fuchsia-500/40 text-[10px] font-bold transition cursor-pointer"
                    >
                      Trailer
                    </button>
                  )}
                  {pct > 0 && (
                    <div className="absolute bottom-0 left-0 right-0 h-1.5 bg-slate-950/80">
                      <div className="h-full bg-amber-400" style={{ width: `${pct}%` }} />
                    </div>
                  )}
                </div>
                <div className="p-4 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span>
                      {movie.genre} &bull; {movie.year}
                    </span>
                    {pct > 0 && <span className="text-amber-300 font-semibold">{pct}%</span>}
                  </div>
                  <h4 className="text-sm font-bold text-white truncate">{movie.title}</h4>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="space-y-3 pt-2 border-t border-slate-800">
        <h3 className="text-sm font-extrabold uppercase tracking-wider text-amber-400">
          Suggested For You
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {suggestedMovies.map((movie) => (
            <button
              key={movie.id}
              type="button"
              onClick={() => {
                setSelectedSlug(movie.slug);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="text-left rounded-xl bg-slate-900/70 hover:bg-slate-900 border border-slate-800 hover:border-amber-400/50 p-3 flex items-center gap-3 transition cursor-pointer"
            >
              <img
                src={movie.posterUrl}
                alt={movie.title}
                className="w-16 h-12 rounded-lg object-cover shrink-0"
              />
              <div className="min-w-0">
                <p className="text-xs font-bold text-white truncate">{movie.title}</p>
                <p className="text-[11px] text-slate-400">
                  {movie.genre} &bull; {movie.duration}
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}