'use client';

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { CloudMoMovie, INITIAL_CLOUDMO_MOVIES } from '@/lib/cloudmoData';

// Replace with your real Telegram group invite link
const TELEGRAM_GROUP_URL = 'https://t.me/your_group_link';

// A movie shows under a category when its genre text contains that word
const CATEGORIES = ['Action', 'Anime', 'Series', 'Comedy', 'Drama', 'Horror', 'Sci-Fi'];

const BOOKMARKS_KEY = 'cloudmo_bookmarks_v1';
const HISTORY_KEY = 'cloudmo_history_v1';

type History = Record<string, number>; // slug -> time last opened

const inCategory = (m: CloudMoMovie, category: string) =>
  m.genre.toLowerCase().includes(category.toLowerCase());

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeStorage(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage errors
  }
}

export default function CloudMoStreamer() {
  const searchParams = useSearchParams();
  const movieParam = searchParams.get('movie');

  const [movies, setMovies] = useState<CloudMoMovie[]>(INITIAL_CLOUDMO_MOVIES);
  const [openSlug, setOpenSlug] = useState<string | null>(movieParam);
  const [view, setView] = useState('All');
  const [search, setSearch] = useState('');
  const [bookmarks, setBookmarks] = useState<string[]>([]);
  const [history, setHistory] = useState<History>({});
  const [copied, setCopied] = useState('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/cloudmo/movies', { cache: 'no-store' });
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled && Array.isArray(data?.movies) && data.movies.length > 0) {
          setMovies(data.movies);
        }
      } catch {
        // keep the built-in list
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    setBookmarks(readStorage<string[]>(BOOKMARKS_KEY, []));
    setHistory(readStorage<History>(HISTORY_KEY, {}));
  }, []);

  useEffect(() => {
    setOpenSlug(movieParam);
  }, [movieParam]);

  const openMovie = movies.find((m) => m.slug === openSlug);

  const recent = movies
    .filter((m) => history[m.slug])
    .sort((a, b) => history[b.slug] - history[a.slug]);
  const lastWatched = recent[0];

  const matches = movies.filter((m) => {
    const q = search.toLowerCase();
    return m.title.toLowerCase().includes(q) || m.genre.toLowerCase().includes(q);
  });

  const shown =
    view === 'Saved'
      ? matches.filter((m) => bookmarks.includes(m.slug))
      : view === 'Continue watching'
        ? recent.filter((m) => matches.includes(m))
        : view === 'All'
          ? matches
          : matches.filter((m) => inCategory(m, view));

  // On "All" with no search, group into rows by category
  const grouped = view === 'All' && !search;
  const rows = grouped
    ? [
        ...CATEGORIES.map((c) => ({ title: c, items: movies.filter((m) => inCategory(m, c)) })),
        { title: 'More', items: movies.filter((m) => !CATEGORIES.some((c) => inCategory(m, c))) },
      ].filter((r) => r.items.length > 0)
    : [];

  const markWatched = (slug: string) => {
    const next = { ...history, [slug]: Date.now() };
    setHistory(next);
    writeStorage(HISTORY_KEY, next);
  };

  const toggleSaved = (slug: string) => {
    const next = bookmarks.includes(slug)
      ? bookmarks.filter((s) => s !== slug)
      : [...bookmarks, slug];
    setBookmarks(next);
    writeStorage(BOOKMARKS_KEY, next);
  };

  const copyLink = async (slug: string) => {
    const url = `${window.location.origin}/cloudmo?movie=${slug}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied('Link copied');
    } catch {
      setCopied(url);
    }
  };

  const open = (slug: string) => {
    setCopied('');
    setOpenSlug(slug);
  };

  const card = (m: CloudMoMovie) => (
    <button
      key={m.id}
      type="button"
      onClick={() => open(m.slug)}
      className="w-36 sm:w-44 shrink-0 text-left cursor-pointer group"
    >
      <div className="aspect-[2/3] rounded-xl overflow-hidden bg-slate-900 border border-slate-800 group-hover:border-amber-400 group-focus-visible:border-amber-400">
        {m.posterUrl ? (
          <img src={m.posterUrl} alt="" className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center p-3 text-center text-xs text-slate-500">
            {m.title}
          </div>
        )}
      </div>
      <p className="mt-2 text-sm font-bold text-white truncate">{m.title}</p>
      <p className="text-xs text-slate-400 truncate">
        {m.year}, {m.genre}
      </p>
    </button>
  );

  return (
    <div className="space-y-6">
      <input
        type="search"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search movies and series"
        className="w-full md:w-96 rounded-xl bg-slate-900 border border-slate-800 focus:border-amber-400 focus:outline-none px-4 py-2.5 text-sm text-white"
      />

      <nav className="flex gap-2 overflow-x-auto pb-1">
        {['All', ...CATEGORIES, 'Continue watching', 'Saved'].map((name) => (
          <button
            key={name}
            type="button"
            onClick={() => setView(name)}
            className={`shrink-0 px-4 py-2 rounded-full text-xs font-bold border cursor-pointer ${
              view === name
                ? 'bg-amber-400 text-slate-950 border-amber-300'
                : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-600'
            }`}
          >
            {name}
          </button>
        ))}
      </nav>

      {lastWatched && view === 'All' && !search && (
        <button
          type="button"
          onClick={() => open(lastWatched.slug)}
          className="w-full text-left rounded-2xl bg-slate-900 border border-amber-400/40 p-4 cursor-pointer"
        >
          <p className="text-xs text-amber-300">Continue watching</p>
          <p className="text-lg font-black text-white">{lastWatched.title}</p>
          <p className="text-xs text-slate-400">
            Last opened {new Date(history[lastWatched.slug]).toLocaleString()}
          </p>
        </button>
      )}

      {grouped ? (
        rows.map((row) => (
          <section key={row.title} className="space-y-3">
            <h3 className="text-base font-extrabold text-white">{row.title}</h3>
            <div className="flex gap-4 overflow-x-auto pb-2">{row.items.map(card)}</div>
          </section>
        ))
      ) : shown.length > 0 ? (
        <div className="flex flex-wrap gap-4">{shown.map(card)}</div>
      ) : (
        <p className="text-sm text-slate-400">
          Nothing here yet. Try another category or ask in our Telegram group.
        </p>
      )}

      <section className="rounded-2xl bg-slate-900 border border-slate-800 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-extrabold text-white">Can&apos;t find a movie?</h3>
          <p className="text-sm text-slate-400">
            Join our Telegram group to search for titles and request new ones.
          </p>
        </div>
        <a
          href={TELEGRAM_GROUP_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="shrink-0 px-5 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-sm font-extrabold text-center"
        >
          Join the Telegram group
        </a>
      </section>

      {openMovie && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={() => setOpenSlug(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={openMovie.title}
            className="w-full max-w-md max-h-full overflow-y-auto rounded-2xl bg-slate-900 border border-slate-700 p-5 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <h2 className="text-xl font-black text-white">{openMovie.title}</h2>
              <button
                type="button"
                onClick={() => setOpenSlug(null)}
                className="text-sm text-slate-400 hover:text-white cursor-pointer"
              >
                Close
              </button>
            </div>
            <p className="text-xs text-slate-400">
              {openMovie.year}, {openMovie.genre}, {openMovie.duration}
            </p>
            <p className="text-sm text-slate-300">{openMovie.description}</p>

            <a
              href={openMovie.teraboxUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => markWatched(openMovie.slug)}
              className="block text-center px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-sm font-extrabold"
            >
              View on TeraBox
            </a>

            <div className="flex flex-wrap gap-4 text-xs font-bold text-slate-300">
              <button type="button" onClick={() => toggleSaved(openMovie.slug)} className="cursor-pointer">
                {bookmarks.includes(openMovie.slug) ? 'Remove from saved' : 'Save'}
              </button>
              <button type="button" onClick={() => copyLink(openMovie.slug)} className="cursor-pointer">
                Copy share link
              </button>
              {openMovie.trailerUrl && (
                <a href={openMovie.trailerUrl} target="_blank" rel="noopener noreferrer">
                  Watch trailer
                </a>
              )}
            </div>
            {copied && <p className="text-xs text-emerald-300">{copied}</p>}
          </div>
        </div>
      )}
    </div>
  );
}