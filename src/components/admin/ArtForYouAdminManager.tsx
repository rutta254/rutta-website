'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

type MediaKind = 'video' | 'series' | 'stills';

type ArtItem = {
  id: string;
  title: string;
  kind: MediaKind;
  role: string;
  year: string;
  summary: string;
  youtubeUrl: string | null;
  imageUrl: string | null;
  accentTag: string;
  sortOrder: number;
};

export default function ArtForYouAdminManager() {
  const [items, setItems] = useState<ArtItem[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [title, setTitle] = useState('');
  const [kind, setKind] = useState<MediaKind>('video');
  const [role, setRole] = useState('Writer • Director • Editor');
  const [year, setYear] = useState('2026');
  const [accentTag, setAccentTag] = useState('Music Visual');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [summary, setSummary] = useState('');
  const [status, setStatus] = useState('');
  const [saving, setSaving] = useState(false);

  const loadIntoForm = (item: ArtItem) => {
    setSelectedId(item.id);
    setTitle(item.title);
    setKind(item.kind);
    setRole(item.role);
    setYear(item.year);
    setAccentTag(item.accentTag);
    setYoutubeUrl(item.youtubeUrl ?? '');
    setImageUrl(item.imageUrl ?? '');
    setSummary(item.summary);
  };

  const resetForm = () => {
    setSelectedId('');
    setTitle('');
    setKind('video');
    setRole('Writer • Director • Editor');
    setYear('2026');
    setAccentTag('Music Visual');
    setYoutubeUrl('');
    setImageUrl('');
    setSummary('');
  };

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await fetch('/api/art-for-you', { cache: 'no-store' });
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled && Array.isArray(data.items)) {
          setItems(data.items);
          if (data.items[0]) loadIntoForm(data.items[0]);
        }
      } catch {
        // Ignore
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setStatus('Choose an image under 2 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setImageUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatus('');

    const payload = {
      title: title.trim(),
      kind,
      role: role.trim(),
      year: year.trim(),
      accentTag: accentTag.trim(),
      youtubeUrl: youtubeUrl.trim() || null,
      imageUrl: imageUrl.trim() || null,
      summary: summary.trim(),
    };

    try {
      const url = selectedId ? `/api/art-for-you/${selectedId}` : '/api/art-for-you';
      const method = selectedId ? 'PATCH' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        setStatus('Could not save item.');
        return;
      }
      const data = await res.json();
      if (data.item) {
        setItems((prev) =>
          selectedId
            ? prev.map((x) => (x.id === data.item.id ? data.item : x))
            : [data.item, ...prev]
        );
        setSelectedId(data.item.id);
        setStatus(`Saved "${data.item.title}" to Neon.`);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedId) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/art-for-you/${selectedId}`, { method: 'DELETE' });
      if (res.ok) {
        const next = items.filter((x) => x.id !== selectedId);
        setItems(next);
        if (next[0]) loadIntoForm(next[0]);
        else resetForm();
        setStatus('Deleted item.');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-black text-white">
            Art for You <span className="text-amber-400">Admin Manager</span>
          </h2>
          <p className="text-xs text-slate-400">
            Upload mobile stills, attach YouTube links, and manage Ruta Made It portfolio items.
          </p>
        </div>
        <Link
          href="/art-for-you"
          className="px-4 py-2 rounded-xl bg-amber-400 text-slate-950 text-xs font-extrabold"
        >
          View /art-for-you &rarr;
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        <form
          onSubmit={handleSave}
          className="lg:col-span-3 rounded-2xl bg-slate-900/90 border border-slate-800 p-5 space-y-3"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Title"
              className="rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-white"
            />
            <select
              value={kind}
              onChange={(e) => setKind(e.target.value as MediaKind)}
              className="rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-white"
            >
              <option value="video">Music / Video</option>
              <option value="series">Series (3 Eps)</option>
              <option value="stills">Mobile Stills</option>
            </select>
            <input
              value={accentTag}
              onChange={(e) => setAccentTag(e.target.value)}
              placeholder="Badge tag"
              className="rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-white"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              value={role}
              onChange={(e) => setRole(e.target.value)}
              placeholder="Role"
              className="rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-white"
            />
            <input
              value={year}
              onChange={(e) => setYear(e.target.value)}
              placeholder="Year / Era"
              className="rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-white"
            />
          </div>

          <input
            value={youtubeUrl}
            onChange={(e) => setYoutubeUrl(e.target.value)}
            placeholder="YouTube URL (https://youtu.be/...)"
            className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-white"
          />

          <div className="rounded-xl bg-slate-950 border border-slate-800 p-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-bold text-amber-300">Still Image Upload / URL</label>
              <input type="file" accept="image/*" onChange={handleFile} className="text-[11px]" />
            </div>
            <input
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="https://... or uploaded image"
              className="w-full rounded-xl bg-slate-900 border border-slate-800 px-3 py-2 text-xs text-white"
            />
          </div>

          <textarea
            rows={3}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="Story / production notes"
            className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-white"
          />

          <div className="flex gap-3">
            <button
              type="submit"
              disabled={saving}
              className="flex-1 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 py-2.5 text-xs font-extrabold cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save Portfolio Item'}
            </button>
            {selectedId && (
              <button
                type="button"
                disabled={saving}
                onClick={handleDelete}
                className="px-4 rounded-xl bg-rose-500/15 border border-rose-400/40 text-rose-200 text-xs font-extrabold cursor-pointer"
              >
                Delete
              </button>
            )}
          </div>

          {status && <p className="text-xs text-emerald-300">{status}</p>}
        </form>

        <div className="lg:col-span-2 rounded-2xl bg-slate-900/90 border border-slate-800 p-4 space-y-2">
          <button
            type="button"
            onClick={resetForm}
            className="w-full rounded-xl bg-white/10 hover:bg-white/15 py-2 text-xs font-bold cursor-pointer"
          >
            + New Item
          </button>
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => loadIntoForm(item)}
              className={`w-full text-left rounded-xl border p-3 cursor-pointer ${
                selectedId === item.id
                  ? 'bg-amber-400/15 border-amber-400'
                  : 'bg-slate-950 border-slate-800'
              }`}
            >
              <p className="text-sm font-bold text-white">{item.title}</p>
              <p className="text-[11px] text-slate-400">
                {item.kind} &bull; {item.year}
              </p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
