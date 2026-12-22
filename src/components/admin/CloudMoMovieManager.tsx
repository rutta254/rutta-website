'use client';

import { useEffect, useState, ChangeEvent, FormEvent } from 'react';
import Link from 'next/link';
import type { CloudMoMovie } from '@/lib/cloudmoData';

const MAX_INLINE_IMAGE_BYTES = 2 * 1024 * 1024;

export default function CloudMoMovieManager() {
  const [movies, setMovies] = useState<CloudMoMovie[]>([]);
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [genre, setGenre] = useState('Sci-Fi');
  const [duration, setDuration] = useState('1h 45m');
  const [description, setDescription] = useState('');
  const [posterUrl, setPosterUrl] = useState('');
  const [trailerUrl, setTrailerUrl] = useState('');
  const [streamUrl, setStreamUrl] = useState('');
  const [teraboxUrl, setTeraboxUrl] = useState('https://terabox.com/');
  const [tagsText, setTagsText] = useState('Featured');
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [saving, setSaving] = useState(false);

  const loadMovies = async () => {
    try {
      const res = await fetch('/api/cloudmo/movies', { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data?.movies)) setMovies(data.movies);
    } catch {
      // ignore initial load error
    }
  };

  useEffect(() => {
    loadMovies();
  }, []);

  const handlePosterFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMessage('');

    if (!file.type.startsWith('image/')) {
      setErrorMessage('Please select a valid image file (JPG, PNG, WEBP).');
      return;
    }
    if (file.size > MAX_INLINE_IMAGE_BYTES) {
      setErrorMessage('Poster image must be under 2 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setPosterUrl(reader.result);
    };
    reader.onerror = () => setErrorMessage('Could not read the selected image file.');
    reader.readAsDataURL(file);
  };

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!slug) {
      setSlug(
        val
          .toLowerCase()
          .trim()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '')
      );
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setStatusMessage('');

    const finalSlug = (slug || title)
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    if (!title.trim() || !finalSlug || !teraboxUrl.trim()) {
      setErrorMessage('Title and TeraBox link are required.');
      return;
    }

    setSaving(true);
    try {
      const res = await fetch('/api/cloudmo/movies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          slug: finalSlug,
          title: title.trim(),
          year: Number(year) || new Date().getFullYear(),
          genre: genre.trim() || 'General',
          duration: duration.trim() || '1h 30m',
          description: description.trim(),
          posterUrl,
          trailerUrl: trailerUrl.trim() || undefined,
          streamUrl: streamUrl.trim() || undefined,
          teraboxUrl: teraboxUrl.trim(),
          tags: tagsText
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean),
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMessage(data?.error || `Failed to save movie (HTTP ${res.status}).`);
        return;
      }

      setStatusMessage(`Saved "${title.trim()}"! Live at /cloudmo?movie=${finalSlug}`);
      setTitle('');
      setSlug('');
      setDescription('');
      setPosterUrl('');
      setTrailerUrl('');
      setStreamUrl('');
      await loadMovies();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Network error saving movie.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-white">
            CloudMo <span className="text-amber-400">Movie Manager</span>
          </h2>
          <p className="text-xs text-slate-400">
            Upload posters, attach trailers, and publish streams to /cloudmo.
          </p>
        </div>
        <Link
          href="/cloudmo"
          className="px-4 py-2 rounded-xl bg-amber-400 text-slate-950 text-xs font-extrabold hover:bg-amber-300 transition"
        >
          Open /cloudmo Player &rarr;
        </Link>
      </div>

      {statusMessage && (
        <div className="rounded-xl bg-emerald-500/15 border border-emerald-500/40 px-4 py-2.5 text-xs text-emerald-200">
          {statusMessage}
        </div>
      )}
      {errorMessage && (
        <div className="rounded-xl bg-rose-500/15 border border-rose-500/40 px-4 py-2.5 text-xs text-rose-200">
          {errorMessage}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl bg-slate-900/90 border border-slate-800 p-5 space-y-4"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-slate-300">Movie Title *</span>
            <input
              type="text"
              value={title}
              onChange={(e) => handleTitleChange(e.target.value)}
              placeholder="e.g. Deep Orbit"
              className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-white"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-slate-300">URL Slug</span>
            <input
              type="text"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="deep-orbit"
              className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-white"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-slate-300">Genre</span>
            <input
              type="text"
              value={genre}
              onChange={(e) => setGenre(e.target.value)}
              className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-white"
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-300">Year</span>
              <input
                type="number"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-white"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-300">Duration</span>
              <input
                type="text"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-white"
              />
            </label>
          </div>
        </div>

        <div className="rounded-xl bg-slate-950 border border-dashed border-slate-700 p-4 flex flex-col sm:flex-row sm:items-center gap-4">
          {posterUrl ? (
            <img
              src={posterUrl}
              alt="Poster preview"
              className="w-28 h-20 rounded-lg object-cover border border-slate-800 shrink-0"
            />
          ) : (
            <div className="w-28 h-20 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-center text-[10px] text-slate-500 shrink-0">
              No Image
            </div>
          )}
          <div className="space-y-1.5 flex-1">
            <label className="block text-xs font-bold text-slate-200">
              Upload Poster Image (max 2 MB)
            </label>
            <input
              type="file"
              accept="image/*"
              onChange={handlePosterFileChange}
              className="block w-full text-xs text-slate-400 cursor-pointer"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <input
            type="url"
            value={trailerUrl}
            onChange={(e) => setTrailerUrl(e.target.value)}
            placeholder="Trailer URL (.mp4 or YouTube)"
            className="rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-white"
          />
          <input
            type="url"
            value={streamUrl}
            onChange={(e) => setStreamUrl(e.target.value)}
            placeholder="Direct Stream URL (.mp4, optional)"
            className="rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-white"
          />
          <input
            type="url"
            value={teraboxUrl}
            onChange={(e) => setTeraboxUrl(e.target.value)}
            placeholder="TeraBox Link *"
            className="rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-white"
          />
          <input
            type="text"
            value={tagsText}
            onChange={(e) => setTagsText(e.target.value)}
            placeholder="Tags (comma-separated)"
            className="rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-white"
          />
        </div>

        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
          placeholder="Short synopsis..."
          className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-white"
        />

        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-slate-950 text-xs font-extrabold cursor-pointer"
        >
          {saving ? 'Publishing...' : 'Publish Movie to CloudMo'}
        </button>
      </form>

      <section className="space-y-3">
        <h3 className="text-sm font-extrabold uppercase tracking-wider text-slate-300">
          Published Movies ({movies.length})
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {movies.map((m) => (
            <div
              key={m.id}
              className="rounded-xl bg-slate-900 border border-slate-800 overflow-hidden"
            >
              {m.posterUrl && (
                <img src={m.posterUrl} alt={m.title} className="w-full h-36 object-cover" />
              )}
              <div className="p-3">
                <h4 className="text-sm font-bold text-white truncate">{m.title}</h4>
                <p className="text-[11px] text-slate-400">
                  {m.genre} &bull; {m.year} &bull; {m.duration}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
