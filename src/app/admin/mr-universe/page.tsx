'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

type Movie = {
  id: string;
  slug: string;
  title: string;
  year: number;
  genre: string;
  duration: string;
  description: string;
  posterUrl: string;
  teraboxUrl: string;
};

type ClientRequest = {
  id: string;
  title: string;
  notes: string;
  status: 'PENDING' | 'ADDED';
  createdAt: string;
};

export default function MrUniverseAdminPage() {
  const [activeSlide, setActiveSlide] = useState<'cloudmore' | 'requests' | 'overview'>('cloudmore');
  const [movies, setMovies] = useState<Movie[]>([]);
  const [requests, setRequests] = useState<ClientRequest[]>([]);
  const [status, setStatus] = useState('');

  // Form state for adding a movie/series via TeraBox link
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [genre, setGenre] = useState('Action');
  const [duration, setDuration] = useState('1h 45m');
  const [posterUrl, setPosterUrl] = useState('');
  const [teraboxUrl, setTeraboxUrl] = useState('');
  const [description, setDescription] = useState('');

  const loadData = async () => {
    try {
      const res = await fetch('/api/cloudmo/movies');
      if (res.ok) {
        const data = await res.json();
        setMovies(data.movies || []);
      }
    } catch {
      // ignore fetch error on initial setup
    }
    try {
      const raw = localStorage.getItem('cloudmore_client_requests_v1');
      if (raw) setRequests(JSON.parse(raw));
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAddMovie = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus('Saving to Mr. Universe CloudMore...');
    const finalSlug =
      slug.trim() ||
      title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');

    const res = await fetch('/api/cloudmo/movies', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        slug: finalSlug,
        title,
        year: Number(year),
        genre,
        duration,
        posterUrl,
        teraboxUrl,
        description,
      }),
    });

    if (res.ok) {
      setStatus(`Added "${title}" to CloudMore! Deep link: /mr-universe?movie=${finalSlug}`);
      setTitle('');
      setSlug('');
      setPosterUrl('');
      setTeraboxUrl('');
      setDescription('');
      loadData();
    } else {
      setStatus('Failed to save movie. Check your API route / database connection.');
    }
  };

  const handleCopyTelegramLink = async (movieSlug: string) => {
    const url = `${window.location.origin}/mr-universe?movie=${movieSlug}`;
    try {
      await navigator.clipboard.writeText(url);
      setStatus(`Copied Telegram link: ${url}`);
    } catch {
      setStatus(url);
    }
  };

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 p-4 sm:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <Link href="/admin" className="text-xs text-slate-400 hover:text-amber-400 transition">
              &larr; Back to Admin Hub
            </Link>
            <h1 className="text-2xl sm:text-3xl font-black text-white mt-1">
              Mr. Universe <span className="text-amber-400">Admin Backend</span>
            </h1>
            <p className="text-xs text-slate-400">
              Manage CloudMore TeraBox links, movies/series, and client requests
            </p>
          </div>
          <Link
            href="/mr-universe"
            className="px-4 py-2 rounded-xl bg-slate-900 border border-slate-700 hover:border-amber-400 text-xs font-bold text-amber-300 transition"
          >
            View Client Side &rarr;
          </Link>
        </header>

        {/* Mr. Universe Admin Element Slides */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <button
            type="button"
            onClick={() => setActiveSlide('cloudmore')}
            className={`text-left p-4 rounded-2xl border transition cursor-pointer ${
              activeSlide === 'cloudmore'
                ? 'bg-amber-400/10 border-amber-400 text-white'
                : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
            }`}
          >
            <p className="text-xs font-extrabold uppercase tracking-wider text-amber-400">Slide 1</p>
            <p className="text-base font-black mt-0.5">CloudMore Streaming</p>
            <p className="text-xs text-slate-400 mt-1">Add/manage TeraBox movie &amp; series links</p>
          </button>

          <button
            type="button"
            onClick={() => setActiveSlide('requests')}
            className={`text-left p-4 rounded-2xl border transition cursor-pointer ${
              activeSlide === 'requests'
                ? 'bg-amber-400/10 border-amber-400 text-white'
                : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
            }`}
          >
            <p className="text-xs font-extrabold uppercase tracking-wider text-sky-400">Slide 2</p>
            <p className="text-base font-black mt-0.5">Client Requests ({requests.length})</p>
            <p className="text-xs text-slate-400 mt-1">See movies/series clients asked you to add</p>
          </button>

          <button
            type="button"
            onClick={() => setActiveSlide('overview')}
            className={`text-left p-4 rounded-2xl border transition cursor-pointer ${
              activeSlide === 'overview'
                ? 'bg-amber-400/10 border-amber-400 text-white'
                : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
            }`}
          >
            <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-400">Slide 3</p>
            <p className="text-base font-black mt-0.5">Cloud Overview</p>
            <p className="text-xs text-slate-400 mt-1">Platform stats &amp; Telegram channel link</p>
          </button>
        </div>

        {status && (
          <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 px-4 py-2.5 text-xs text-amber-200">
            {status}
          </div>
        )}

        {/* Active Slide: CloudMore Manager */}
        {activeSlide === 'cloudmore' && (
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
            <form
              onSubmit={handleAddMovie}
              className="lg:col-span-2 rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-3"
            >
              <h2 className="text-sm font-extrabold uppercase tracking-wider text-amber-400">
                Add Movie / Series (TeraBox)
              </h2>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Title (e.g., Interstellar)"
                className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-white"
              />
              <input
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="Custom slug (optional, e.g., interstellar)"
                className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-white"
              />
              <div className="grid grid-cols-3 gap-2">
                <input
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                  placeholder="Year"
                  className="rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-white"
                />
                <input
                  value={genre}
                  onChange={(e) => setGenre(e.target.value)}
                  placeholder="Genre"
                  className="rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-white"
                />
                <input
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  placeholder="Duration"
                  className="rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-white"
                />
              </div>
              <input
                required
                value={teraboxUrl}
                onChange={(e) => setTeraboxUrl(e.target.value)}
                placeholder="TeraBox Referral / Stream Link (https://...)"
                className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-white"
              />
              <input
                value={posterUrl}
                onChange={(e) => setPosterUrl(e.target.value)}
                placeholder="Poster Image URL (https://...)"
                className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-white"
              />
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Short synopsis..."
                className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-white"
              />
              <button
                type="submit"
                className="w-full rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 py-2.5 text-xs font-extrabold transition cursor-pointer"
              >
                Publish to Mr. Universe CloudMore
              </button>
            </form>

            <div className="lg:col-span-3 rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-3">
              <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-300">
                Published Catalog ({movies.length})
              </h2>
              {movies.length === 0 ? (
                <p className="text-xs text-slate-400">No movies added yet. Use the form on the left to publish your first TeraBox link.</p>
              ) : (
                <div className="space-y-2.5">
                  {movies.map((m) => (
                    <div
                      key={m.id}
                      className="rounded-xl bg-slate-950 border border-slate-800 p-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-white truncate">{m.title}</p>
                        <p className="text-[11px] text-slate-400">
                          {m.genre} &bull; {m.year} &bull; {m.duration}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleCopyTelegramLink(m.slug)}
                          className="px-3 py-1.5 rounded-lg bg-sky-500/15 border border-sky-500/40 text-sky-300 text-[11px] font-bold cursor-pointer"
                        >
                          Copy TG Link
                        </button>
                        <a
                          href={m.teraboxUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3 py-1.5 rounded-lg bg-amber-400/15 border border-amber-400/40 text-amber-300 text-[11px] font-bold"
                        >
                          TeraBox
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Active Slide: Client Requests */}
        {activeSlide === 'requests' && (
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-3">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-sky-400">
              Client Movie &amp; Series Requests
            </h2>
            {requests.length === 0 ? (
              <p className="text-xs text-slate-400">
                When clients submit a request from Mr. Universe CloudMore, it will show up here.
              </p>
            ) : (
              <div className="space-y-2">
                {requests.map((r) => (
                  <div key={r.id} className="rounded-xl bg-slate-950 border border-slate-800 p-3">
                    <p className="text-sm font-bold text-white">{r.title}</p>
                    {r.notes && <p className="text-xs text-slate-400 mt-0.5">{r.notes}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Active Slide: Overview */}
        {activeSlide === 'overview' && (
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-6 space-y-2">
            <h2 className="text-base font-extrabold text-emerald-400">Mr. Universe Cloud Overview</h2>
            <p className="text-xs text-slate-300">
              Total Published Titles: <strong className="text-white">{movies.length}</strong> &bull;
              Pending Client Requests: <strong className="text-white">{requests.length}</strong>
            </p>
          </div>
        )}
      </div>
    </main>
  );
}