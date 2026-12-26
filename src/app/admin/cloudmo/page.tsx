'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import type { CloudMoMovie } from '@/lib/cloudmoData';

const CATEGORIES = ['Action', 'Anime', 'Series', 'Comedy', 'Drama', 'Horror', 'Sci-Fi'];

const EMPTY = {
  slug: '',
  title: '',
  year: String(new Date().getFullYear()),
  duration: '',
  description: '',
  posterUrl: '',
  teraboxUrl: '',
  genre: 'Action',
  streamUrl: '',
  tags: [] as string[],
  sortOrder: 0,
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
  const [uploading, setUploading] = useState(false);
  const [reordering, setReordering] = useState(false);
  const [previewBroken, setPreviewBroken] = useState(false);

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

  const set = (key: keyof typeof EMPTY, value: string | number) =>
    setForm((f) => ({ ...f, [key]: value }));

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setMessage('');
    setPreviewBroken(false);

    try {
      const fd = new FormData();
      fd.append('file', file);

      const res = await fetch('/api/cloudmo/upload', {
        method: 'POST',
        body: fd,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.url) {
        setMessage(data.error || 'Image upload failed.');
        return;
      }

      setForm((f) => ({ ...f, posterUrl: data.url }));
      setMessage('Poster uploaded. Click Save changes / Add movie to publish.');
    } catch {
      setMessage('Network error while uploading poster.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (![form.teraboxUrl, form.posterUrl].every((u) => !u || u.trim().startsWith('https://'))) {
      setMessage('Links must start with https://');
      return;
    }

    if (!form.posterUrl) {
      setMessage('Add a poster first. If the upload failed, the movie has not been saved.');
      return;
    }
    const isEditing = Boolean(form.slug);
    let slug = form.slug || slugify(form.title) || `movie-${Date.now()}`;
    if (!isEditing && movies.some((m) => m.slug === slug)) {
      slug = `${slug}-${Date.now()}`;
    }

    const nextSortOrder = isEditing ? form.sortOrder : movies.length;

    setBusy(true);
    try {
      const res = await fetch('/api/cloudmo/movies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, slug, sortOrder: nextSortOrder }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMessage(data.error || 'Could not save the movie.');
        return;
      }
      setMessage(isEditing ? `Updated "${form.title}".` : `Saved "${form.title}".`);
      setForm(EMPTY);
      setPreviewBroken(false);
      await load();
    } catch {
      setMessage('Network problem. The movie may not have been saved.');
    } finally {
      setBusy(false);
    }
  };

  const edit = (m: CloudMoMovie & { sortOrder?: number }) => {
    const matchedCategory =
      CATEGORIES.find((c) => c.toLowerCase() === m.genre.split(',')[0]?.trim().toLowerCase()) ??
      'Action';

    setForm({
      slug: m.slug,
      title: m.title,
      year: String(m.year),
      duration: m.duration,
      description: m.description,
      posterUrl: m.posterUrl,
      teraboxUrl: m.teraboxUrl,
      genre: matchedCategory,
      streamUrl: m.streamUrl ?? '',
      tags: m.tags ?? [],
      sortOrder: m.sortOrder ?? 0,
    });
    setPreviewBroken(false);
    setMessage(`Editing "${m.title}".`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const moveMovie = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= movies.length) return;

    const reordered = [...movies];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(target, 0, moved);

    const payload = reordered.map((m, i) => ({ slug: m.slug, sortOrder: i }));
    setMovies(reordered);
    setReordering(true);

    try {
      const res = await fetch('/api/cloudmo/movies', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ order: payload }),
      });
      if (!res.ok) {
        setMessage('Could not save the new movie order.');
        await load();
      } else {
        setMessage('Movie order updated.');
      }
    } catch {
      setMessage('Network error while saving order.');
      await load();
    } finally {
      setReordering(false);
    }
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
          <input
            required
            className={input}
            placeholder="Title"
            value={form.title}
            onChange={(e) => set('title', e.target.value)}
          />

          <input
            required
            type="url"
            className={input}
            placeholder="TeraBox link (https://...)"
            value={form.teraboxUrl}
            onChange={(e) => set('teraboxUrl', e.target.value)}
          />

          <div className="space-y-2">
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="url"
                className={input}
                placeholder="Poster image link (https://...) or upload JPEG below"
                value={form.posterUrl}
                onChange={(e) => {
                  setPreviewBroken(false);
                  set('posterUrl', e.target.value);
                }}
              />
              <label className="shrink-0 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-amber-300 flex items-center justify-center cursor-pointer">
                {uploading ? 'Uploading...' : 'Upload JPEG'}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileUpload}
                  disabled={uploading}
                  className="hidden"
                />
              </label>
            </div>

            {form.posterUrl && !previewBroken && (
              <img
                src={form.posterUrl}
                alt="Poster preview"
                onError={() => setPreviewBroken(true)}
                className="h-28 w-20 object-cover rounded-lg border border-slate-700"
              />
            )}
            {form.posterUrl && previewBroken && (
              <p className="text-xs text-rose-300">
                Poster URL could not load—re-upload the JPEG or check the link.
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <select
              aria-label="Genre"
              className={input}
              value={form.genre}
              onChange={(e) => set('genre', e.target.value)}
            >
              {CATEGORIES.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>

            <input
              type="number"
              className={input}
              placeholder="Year"
              value={form.year}
              onChange={(e) => set('year', e.target.value)}
            />

            <input
              className={input}
              placeholder="Length, e.g. 1h 50m"
              value={form.duration}
              onChange={(e) => set('duration', e.target.value)}
            />
          </div>

          <textarea
            rows={3}
            className={input}
            placeholder="Description"
            value={form.description}
            onChange={(e) => set('description', e.target.value)}
          />

          <div className="flex gap-3">
            <button
              disabled={busy || uploading}
              className="px-5 py-2.5 rounded-xl bg-amber-400 text-slate-950 text-sm font-extrabold disabled:opacity-50 cursor-pointer"
            >
              {busy ? 'Saving...' : form.slug ? 'Save changes' : 'Add movie'}
            </button>
            {form.slug && (
              <button
                type="button"
                onClick={() => {
                  setForm(EMPTY);
                  setPreviewBroken(false);
                }}
                className="text-sm text-slate-400 cursor-pointer"
              >
                Cancel edit
              </button>
            )}
          </div>
          {message && <p className="text-sm text-amber-200">{message}</p>}
        </form>

        <ul className="space-y-2">
          {movies.map((m, idx) => (
            <li
              key={m.id}
              className="flex items-center justify-between gap-3 rounded-xl bg-slate-900 border border-slate-800 p-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                {m.posterUrl ? (
                  <img
                    src={m.posterUrl}
                    alt={m.title}
                    className="h-14 w-10 object-cover rounded-md border border-slate-700 shrink-0"
                  />
                ) : (
                  <div className="h-14 w-10 rounded-md bg-slate-800 border border-slate-700 shrink-0 flex items-center justify-center text-[10px] text-slate-400">
                    No img
                  </div>
                )}
                <div className="min-w-0">
                  <p className="font-bold truncate">{m.title}</p>
                  <p className="text-xs text-slate-400 truncate">
                    {m.year} · {m.genre}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 text-sm font-bold">
                <button
                  type="button"
                  disabled={reordering || idx === 0}
                  onClick={() => moveMovie(idx, -1)}
                  className="px-2 py-1 rounded bg-slate-800 text-slate-200 disabled:opacity-30 cursor-pointer"
                  title="Move up"
                >
                  ↑
                </button>
                <button
                  type="button"
                  disabled={reordering || idx === movies.length - 1}
                  onClick={() => moveMovie(idx, 1)}
                  className="px-2 py-1 rounded bg-slate-800 text-slate-200 disabled:opacity-30 cursor-pointer"
                  title="Move down"
                >
                  ↓
                </button>
                <button
                  type="button"
                  onClick={() => edit(m)}
                  className="px-2.5 py-1 text-amber-300 cursor-pointer"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => remove(m)}
                  className="px-2.5 py-1 text-rose-300 cursor-pointer"
                >
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
