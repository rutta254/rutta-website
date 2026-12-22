'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import type { CloudMoMovie } from '@/lib/cloudmoData';

// Keep this list the same as CATEGORIES on the CloudMo page
const CATEGORIES = ['Action', 'Anime', 'Series', 'Comedy', 'Drama', 'Horror', 'Sci-Fi'];

const EMPTY = {
  slug: '',
  title: '',
  year: String(new Date().getFullYear()),
  duration: '',
  description: '',
  posterUrl: '',
  teraboxUrl: '',
  genres: [] as string[],
  streamUrl: '',
  tags: [] as string[],
};

const input =
  'w-full rounded-xl bg-slate-950 border border-slate-800 focus:border-amber-400 focus:outline-none px-3 py-2 text-sm text-white';

const slugify = (text: string) =>
  text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 70);

export default function AdminMoviesPage() {
  const [movies, setMovies] = useState<CloudMoMovie[]>([]);
  const [form, setForm] = useState(EMPTY);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const load = async () => {
    try {
      const res = await fetch('/api/cloudmo/movies', { cache: 'no-store' });
      if (!res.ok) throw new Error();
      const data = await res.json();
      setMovies(data.movies ?? []);
    } catch {
      setMessage('Could not load the movie list. Refresh the page to try again.');
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const set = (key: keyof typeof EMPTY, value: string) => setForm((f) => ({ ...f, [key]: value }));

  const toggleGenre = (g: string) =>
    setForm((f) => ({
      ...f,
      genres: f.genres.includes(g) ? f.genres.filter((x) => x !== g) : [...f.genres, g],
    }));

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (![form.teraboxUrl, form.posterUrl].every((u) => !u || u.trim().startsWith('https://'))) {
      setMessage('Links must start with https://');
      return;
    }

    // A new movie must not overwrite an older one with the same title
    let slug = form.slug || slugify(form.title) || `movie-${Date.now()}`;
    if (!form.slug && movies.some((m) => m.slug === slug)) slug = `${slug}-${Date.now()}`;

    setBusy(true);
    try {
      const res = await fetch('/api/cloudmo/movies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, slug, genre: form.genres.join(', ') }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMessage(data.error || 'Could not save the movie.');
        return;
      }
      setMessage(`Saved "${form.title}".`);
      setForm(EMPTY);
      await load();
    } catch {
      setMessage('Network problem. The movie may not have been saved.');
    } finally {
      setBusy(false);
    }
  };

  const edit = (m: CloudMoMovie) => {
    setForm({
      slug: m.slug,
      title: m.title,
      year: String(m.year),
      duration: m.duration,
      description: m.description,
      posterUrl: m.posterUrl,
      teraboxUrl: m.teraboxUrl,
      genres: m.genre.split(',').map((g) => g.trim()).filter(Boolean),
      streamUrl: m.streamUrl ?? '',
      tags: m.tags ?? [],
    });
    setMessage('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const remove = async (m: CloudMoMovie) => {
    if (!confirm(`Delete "${m.title}"?`)) return;
    const res = await fetch(`/api/cloudmo/movies?slug=${encodeURIComponent(m.slug)}`, {
      method: 'DELETE',
    });
    setMessage(res.ok ? `Deleted "${m.title}".` : 'Could not delete the movie.');
    if (res.ok) {
      if (form.slug === m.slug) setForm(EMPTY);
      await load();
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 px-4 py-6">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center justify-between gap-4">
          <h1 className="text-2xl font-black">CloudMo movies</h1>
          <Link href="/admin" className="text-sm text-amber-300">
            Back to admin
          </Link>
        </div>

        <form onSubmit={save} className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-3">
          <input required className={input} placeholder="Title" value={form.title} onChange={(e) => set('title', e.target.value)} />
          <input required type="url" className={input} placeholder="TeraBox link (https://...)" value={form.teraboxUrl} onChange={(e) => set('teraboxUrl', e.target.value)} />
          <input type="url" className={input} placeholder="Poster image link (https://...)" value={form.posterUrl} onChange={(e) => set('posterUrl', e.target.value)} />
          <div className="grid grid-cols-2 gap-3">
            <input type="number" className={input} placeholder="Year" value={form.year} onChange={(e) => set('year', e.target.value)} />
            <input className={input} placeholder="Length, e.g. 1h 50m or 12 episodes" value={form.duration} onChange={(e) => set('duration', e.target.value)} />
          </div>
          <textarea rows={3} className={input} placeholder="Description" value={form.description} onChange={(e) => set('description', e.target.value)} />

          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((g) => (
              <button
                key={g}
                type="button"
                aria-pressed={form.genres.includes(g)}
                onClick={() => toggleGenre(g)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold border cursor-pointer ${
                  form.genres.includes(g)
                    ? 'bg-amber-400 text-slate-950 border-amber-300'
                    : 'border-slate-700 text-slate-300'
                }`}
              >
                {g}
              </button>
            ))}
          </div>

          <div className="flex gap-3">
            <button disabled={busy} className="px-5 py-2.5 rounded-xl bg-amber-400 text-slate-950 text-sm font-extrabold disabled:opacity-50 cursor-pointer">
              {busy ? 'Saving...' : form.slug ? 'Save changes' : 'Add movie'}
            </button>
            {form.slug && (
              <button type="button" onClick={() => setForm(EMPTY)} className="text-sm text-slate-400 cursor-pointer">
                Cancel
              </button>
            )}
          </div>
          {message && <p className="text-sm text-amber-200">{message}</p>}
        </form>

        <ul className="space-y-2">
          {movies.map((m) => (
            <li key={m.id} className="flex items-center justify-between gap-3 rounded-xl bg-slate-900 border border-slate-800 p-3">
              <div className="min-w-0">
                <p className="font-bold truncate">{m.title}</p>
                <p className="text-xs text-slate-400 truncate">{m.year}, {m.genre}</p>
              </div>
              <div className="flex gap-3 shrink-0 text-sm font-bold">
                <button onClick={() => edit(m)} className="text-slate-200 cursor-pointer">Edit</button>
                <button onClick={() => remove(m)} className="text-rose-300 cursor-pointer">Delete</button>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}