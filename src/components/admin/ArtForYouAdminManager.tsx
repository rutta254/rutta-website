'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

type MediaKind = 'video' | 'series' | 'stills';
type AspectRatio = '16:9' | '3:4' | '9:16';

type ArtItem = {
  id: string;
  title: string;
  kind: MediaKind;
  role: string;
  year: string;
  summary: string;
  scriptText?: string | null;
  location?: string | null;
  taggedPeople?: string[];
  youtubeUrl: string | null;
  imageUrl: string | null;
  aspectRatio?: AspectRatio | string;
  accentTag: string;
  sortOrder: number;
};

const DEFAULT_TAG_BY_KIND: Record<MediaKind, string> = {
  video: 'YouTube 16:9',
  series: 'Episode + Script',
  stills: '3:4 Still',
};

export default function ArtForYouAdminManager() {
  const [items, setItems] = useState<ArtItem[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [filterKind, setFilterKind] = useState<'all' | MediaKind>('all');

  const [title, setTitle] = useState('');
  const [kind, setKind] = useState<MediaKind>('video');
  const [role, setRole] = useState('Writer • Director • Editor');
  const [year, setYear] = useState('2026');
  const [accentTag, setAccentTag] = useState('YouTube 16:9');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('16:9');
  const [scriptText, setScriptText] = useState('');
  const [location, setLocation] = useState('');
  const [taggedPeopleText, setTaggedPeopleText] = useState('');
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
    setAspectRatio(
      item.aspectRatio === '9:16' || item.aspectRatio === '3:4' || item.aspectRatio === '16:9'
        ? item.aspectRatio
        : item.kind === 'stills'
          ? '3:4'
          : '16:9'
    );
    setScriptText(item.scriptText ?? '');
    setLocation(item.location ?? '');
    setTaggedPeopleText((item.taggedPeople ?? []).join(', '));
    setSummary(item.summary);
  };

  const resetForm = (nextKind: MediaKind = 'video') => {
    setSelectedId('');
    setTitle('');
    setKind(nextKind);
    setRole(nextKind === 'stills' ? 'Mobile Photographer' : 'Writer • Director • Editor');
    setYear(nextKind === 'series' ? '3 Eps Produced' : '2026');
    setAccentTag(DEFAULT_TAG_BY_KIND[nextKind]);
    setYoutubeUrl('');
    setImageUrl('');
    setAspectRatio(nextKind === 'stills' ? '3:4' : '16:9');
    setScriptText('');
    setLocation('');
    setTaggedPeopleText('');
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
        // Ignore transient errors
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleKindChange = (nextKind: MediaKind) => {
    setKind(nextKind);
    if (!selectedId) {
      setAccentTag(DEFAULT_TAG_BY_KIND[nextKind]);
      setAspectRatio(nextKind === 'stills' ? '3:4' : '16:9');
    }
  };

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

    const taggedPeople = taggedPeopleText
      .split(',')
      .map((entry) => entry.trim())
      .filter(Boolean);

    const payload = {
      title: title.trim(),
      kind,
      role: role.trim(),
      year: year.trim(),
      accentTag: accentTag.trim() || DEFAULT_TAG_BY_KIND[kind],
      youtubeUrl: youtubeUrl.trim() || null,
      imageUrl: imageUrl.trim() || null,
      aspectRatio: kind === 'stills' ? aspectRatio : '16:9',
      scriptText: kind === 'series' ? scriptText.trim() || null : null,
      location: kind === 'stills' ? location.trim() || null : null,
      taggedPeople: kind === 'stills' ? taggedPeople : [],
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
        setStatus('Could not save item. Check your API route and Prisma columns.');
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
        else resetForm(kind);
        setStatus('Deleted item.');
      }
    } finally {
      setSaving(false);
    }
  };

  const visibleItems =
    filterKind === 'all' ? items : items.filter((item) => item.kind === filterKind);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-black text-white">
            Art for You <span className="text-amber-400">Admin Manager</span>
          </h2>
          <p className="text-xs text-slate-400">
            Manage YouTube music videos, the featured series episode + script, and 3:4 / 9:16 stills.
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
              onChange={(e) => handleKindChange(e.target.value as MediaKind)}
              className="rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-white"
            >
              <option value="video">Music &amp; Videos</option>
              <option value="series">Series (Single Episode)</option>
              <option value="stills">Stills</option>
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
              placeholder="Role (Directed, Shot, Edited)"
              className="rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-white"
            />
            <input
              value={year}
              onChange={(e) => setYear(e.target.value)}
              placeholder="Year / Era"
              className="rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-white"
            />
          </div>

          {kind !== 'stills' && (
            <input
              value={youtubeUrl}
              onChange={(e) => setYoutubeUrl(e.target.value)}
              placeholder="YouTube URL (https://youtu.be/... or watch?v=...)"
              className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-white"
            />
          )}

          {kind === 'series' && (
            <textarea
              rows={6}
              value={scriptText}
              onChange={(e) => setScriptText(e.target.value)}
              placeholder="Paste the episode script, scene beats, or dialogue notes..."
              className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-white font-mono"
            />
          )}

          {kind === 'stills' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Location (e.g. Koma Rock, Nairobi)"
                className="rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-white"
              />
              <input
                value={taggedPeopleText}
                onChange={(e) => setTaggedPeopleText(e.target.value)}
                placeholder="Tagged people (comma-separated)"
                className="rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-white"
              />
              <select
                value={aspectRatio}
                onChange={(e) => setAspectRatio(e.target.value as AspectRatio)}
                className="rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-white"
              >
                <option value="3:4">Ratio 3:4</option>
                <option value="9:16">Ratio 9:16</option>
                <option value="16:9">Ratio 16:9</option>
              </select>
            </div>
          )}

          <div className="rounded-xl bg-slate-950 border border-slate-800 p-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-bold text-amber-300">
                {kind === 'stills' ? 'Still Image Upload / URL' : 'Thumbnail Override / URL'}
              </label>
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
            placeholder="Description / story / production notes"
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

        <div className="lg:col-span-2 rounded-2xl bg-slate-900/90 border border-slate-800 p-4 space-y-2.5">
          <div className="flex flex-wrap gap-1.5">
            {(['all', 'video', 'series', 'stills'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilterKind(tab)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                  filterKind === tab
                    ? 'bg-amber-400 text-slate-950 border-amber-300'
                    : 'bg-slate-950 text-slate-300 border-slate-800'
                }`}
              >
                {tab === 'all' ? 'All' : tab === 'video' ? 'Videos' : tab === 'series' ? 'Series' : 'Stills'}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => resetForm(filterKind === 'all' ? 'video' : filterKind)}
            className="w-full rounded-xl bg-white/10 hover:bg-white/15 py-2 text-xs font-bold cursor-pointer"
          >
            + New Item
          </button>

          <div className="max-h-[520px] overflow-y-auto space-y-2 pr-1">
            {visibleItems.map((item) => (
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
                  {item.kind} &bull; {item.aspectRatio || '16:9'} &bull; {item.year}
                </p>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
