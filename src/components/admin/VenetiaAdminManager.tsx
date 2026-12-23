'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import VenetiaChatRoom from '@/components/VenetiaChatRoom';
import {
  CATEGORY_LABELS,
  DEFAULT_VENETIA_LISTINGS,
  VENETIA_CATEGORIES,
  VENETIA_STORAGE_KEY,
  type VenetiaCategory,
  type VenetiaListing,
  type VenetiaPlatform,
} from '@/lib/venetiaCatalog';

const ALL_PLATFORMS: VenetiaPlatform[] = ['Android', 'iOS', 'Windows', 'macOS', 'Web'];
const PAGE_SIZE = 6;

type InboxMessage = {
  id: string;
  threadId: string;
  listingSlug: string;
  sender: 'buyer' | 'admin';
  senderName: string;
  text: string;
  createdAt: string;
};

export default function VenetiaAdminManager() {
  const [activeTab, setActiveTab] = useState<'catalog' | 'inbox'>('catalog');
  const [listings, setListings] = useState<VenetiaListing[]>(DEFAULT_VENETIA_LISTINGS);
  const [selectedId, setSelectedId] = useState<string>(DEFAULT_VENETIA_LISTINGS[0].id);
  const [filterCategory, setFilterCategory] = useState<'all' | VenetiaCategory>('all');

  const [category, setCategory] = useState<VenetiaCategory>('apps');
  const [name, setName] = useState('');
  const [logo, setLogo] = useState('⚡');
  const [imageUrl, setImageUrl] = useState('');
  const [priceKes, setPriceKes] = useState('650');
  const [billing, setBilling] = useState('Monthly seat');
  const [shortDesc, setShortDesc] = useState('');
  const [description, setDescription] = useState('');
  const [platforms, setPlatforms] = useState<VenetiaPlatform[]>(['Android', 'iOS']);
  const [installStepsText, setInstallStepsText] = useState('');
  const [savedNotice, setSavedNotice] = useState('');
  const [saving, setSaving] = useState(false);

  const [inboxMessages, setInboxMessages] = useState<InboxMessage[]>([]);
  const [selectedThreadId, setSelectedThreadId] = useState<string>('');
  const [adminReply, setAdminReply] = useState('');
  const [sendingReply, setSendingReply] = useState(false);

  const loadIntoForm = (item: VenetiaListing) => {
    setSelectedId(item.id);
    setCategory(item.category);
    setName(item.name);
    setLogo(item.logo);
    setImageUrl(item.imageUrl ?? '');
    setPriceKes(String(item.priceKes));
    setBilling(item.billing);
    setShortDesc(item.shortDesc);
    setDescription(item.description);
    setPlatforms(item.platforms);
    setInstallStepsText(item.installSteps.join('\n'));
  };

  useEffect(() => {
    let cancelled = false;

    async function loadListings() {
      try {
        const res = await fetch('/api/venetia/listings', { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          if (!cancelled && Array.isArray(data.listings) && data.listings.length > 0) {
            setListings(data.listings);
            window.localStorage.setItem(VENETIA_STORAGE_KEY, JSON.stringify(data.listings));
            loadIntoForm(data.listings[0]);
            return;
          }
        }
      } catch {
        // Fallback to localStorage below
      }

      try {
        const saved =
          window.localStorage.getItem(VENETIA_STORAGE_KEY) ??
          window.localStorage.getItem('venesia_listings_v1');
        if (saved && !cancelled) {
          const parsed = JSON.parse(saved) as VenetiaListing[];
          if (Array.isArray(parsed) && parsed.length > 0) {
            setListings(parsed);
            loadIntoForm(parsed[0]);
            return;
          }
        }
      } catch {
        // Keep defaults
      }

      if (!cancelled) {
        loadIntoForm(DEFAULT_VENETIA_LISTINGS[0]);
      }
    }

    loadListings();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (activeTab !== 'inbox') return;
    let active = true;

    async function loadInbox() {
      try {
        const res = await fetch('/api/venetia/chat?inbox=1', { cache: 'no-store' });
        if (!res.ok || !active) return;
        const data = await res.json();
        if (Array.isArray(data.messages)) {
          setInboxMessages(data.messages);
          if (!selectedThreadId && data.messages.length > 0) {
            setSelectedThreadId(data.messages[0].threadId);
          }
        }
      } catch {
        // Ignore transient poll errors
      }
    }

    loadInbox();
    const timer = window.setInterval(loadInbox, 5000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [activeTab, selectedThreadId]);

  const filteredListings = useMemo(() => {
    if (filterCategory === 'all') return listings;
    return listings.filter((item) => item.category === filterCategory);
  }, [listings, filterCategory]);

  const categoryPageCount = useMemo(() => {
    const target = filterCategory === 'all' ? category : filterCategory;
    return listings.filter((item) => item.category === target).length;
  }, [listings, filterCategory, category]);

  const threads = useMemo(() => {
    const map = new Map<
      string,
      { threadId: string; listingSlug: string; lastMessage: InboxMessage; count: number }
    >();
    for (const msg of inboxMessages) {
      const existing = map.get(msg.threadId);
      if (!existing) {
        map.set(msg.threadId, {
          threadId: msg.threadId,
          listingSlug: msg.listingSlug,
          lastMessage: msg,
          count: 1,
        });
      } else {
        existing.count += 1;
      }
    }
    return Array.from(map.values());
  }, [inboxMessages]);

  const activeThreadMessages = useMemo(
    () =>
      inboxMessages
        .filter((msg) => msg.threadId === selectedThreadId)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    [inboxMessages, selectedThreadId]
  );

  const activeThreadListingSlug = useMemo(
    () => threads.find((t) => t.threadId === selectedThreadId)?.listingSlug ?? '',
    [threads, selectedThreadId]
  );

  const handleImageFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setSavedNotice('Pick an image under 2 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setImageUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const togglePlatform = (platform: VenetiaPlatform) => {
    setPlatforms((prev) =>
      prev.includes(platform) ? prev.filter((p) => p !== platform) : [...prev, platform]
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedNotice('');

    const slug =
      name
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '') || `item-${Date.now()}`;

    const updatedItem: VenetiaListing = {
      id: selectedId || `venetia-${Date.now()}`,
      slug,
      category,
      name: name.trim(),
      logo: logo.trim() || '⚡',
      imageUrl: imageUrl.trim() || null,
      priceKes: Math.max(0, Number(priceKes) || 0),
      billing: billing.trim() || 'Seat',
      shortDesc: shortDesc.trim(),
      description: description.trim(),
      platforms: platforms.length > 0 ? platforms : ['Web'],
      installSteps: installStepsText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
      deliveryNote: 'Delivered to WhatsApp, Telegram username, or Email.',
    };

    try {
      const res = await fetch('/api/venetia/listings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedItem),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.listing) {
          updatedItem.id = data.listing.id;
        }
      }
    } catch {
      // Still keep local cache updated so offline edits are not lost
    }

    const next = listings.some((item) => item.id === updatedItem.id)
      ? listings.map((item) => (item.id === updatedItem.id ? updatedItem : item))
      : [updatedItem, ...listings];

    setListings(next);
    setSelectedId(updatedItem.id);
    window.localStorage.setItem(VENETIA_STORAGE_KEY, JSON.stringify(next));
    setSavedNotice(`Saved "${updatedItem.name}" under ${CATEGORY_LABELS[category].title}.`);
    setSaving(false);
  };

  const handleDelete = async () => {
    if (!selectedId) return;
    setSaving(true);
    setSavedNotice('');

    try {
      await fetch(`/api/venetia/listings/${encodeURIComponent(selectedId)}`, {
        method: 'DELETE',
      });
    } catch {
      // Ignore network error and update local state
    }

    const next = listings.filter((item) => item.id !== selectedId);
    setListings(next);
    window.localStorage.setItem(VENETIA_STORAGE_KEY, JSON.stringify(next));
    if (next[0]) {
      loadIntoForm(next[0]);
    } else {
      setSelectedId(`venetia-${Date.now()}`);
      setName('');
    }
    setSavedNotice('Listing deleted.');
    setSaving(false);
  };

  const handleAdminReply = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = adminReply.trim();
    if (!text || !selectedThreadId || !activeThreadListingSlug || sendingReply) return;

    setSendingReply(true);
    try {
      const res = await fetch('/api/venetia/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          threadId: selectedThreadId,
          listingSlug: activeThreadListingSlug,
          sender: 'admin',
          senderName: 'Venetia Admin',
          text,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.message) {
          setInboxMessages((prev) => [data.message, ...prev]);
        }
        setAdminReply('');
      }
    } finally {
      setSendingReply(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-white">
            Venetia <span className="text-amber-400">Admin Control</span>
          </h2>
          <p className="text-xs text-slate-400">
            Manage all 6 toggles in Neon DB and reply to pre-purchase buyer chats.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('catalog')}
            className={`px-3.5 py-2 rounded-xl text-xs font-extrabold border cursor-pointer ${
              activeTab === 'catalog'
                ? 'bg-amber-400 text-slate-950 border-amber-300'
                : 'bg-slate-900 text-white border-slate-700'
            }`}
          >
            Catalog Manager
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('inbox')}
            className={`px-3.5 py-2 rounded-xl text-xs font-extrabold border cursor-pointer ${
              activeTab === 'inbox'
                ? 'bg-amber-400 text-slate-950 border-amber-300'
                : 'bg-slate-900 text-white border-slate-700'
            }`}
          >
            Buyer Chat Inbox ({threads.length})
          </button>
          <Link
            href="/mr-universe/venetia"
            className="px-4 py-2 rounded-xl bg-white/10 text-white text-xs font-extrabold hover:bg-white/15 transition"
          >
            Open /mr-universe/venetia &rarr;
          </Link>
        </div>
      </div>

      {activeTab === 'inbox' ? (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          <div className="lg:col-span-2 rounded-2xl bg-slate-900/90 border border-slate-800 p-4 space-y-2">
            <p className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
              Active Buyer Threads
            </p>
            {threads.length === 0 ? (
              <p className="text-xs text-slate-400 py-8 text-center">
                No buyer inquiries yet. Messages sent on any listing page appear here.
              </p>
            ) : (
              threads.map((thread) => (
                <button
                  key={thread.threadId}
                  type="button"
                  onClick={() => setSelectedThreadId(thread.threadId)}
                  className={`w-full text-left rounded-xl border p-3 cursor-pointer ${
                    selectedThreadId === thread.threadId
                      ? 'bg-amber-400/15 border-amber-400'
                      : 'bg-slate-950 border-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black text-white truncate">
                      {thread.listingSlug}
                    </span>
                    <span className="text-[10px] font-bold text-amber-300">
                      {thread.count} msgs
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 truncate mt-1">
                    {thread.lastMessage.senderName}: {thread.lastMessage.text}
                  </p>
                </button>
              ))
            )}
          </div>

          <div className="lg:col-span-3 rounded-2xl bg-slate-900/90 border border-slate-800 p-5 space-y-4">
            {!selectedThreadId ? (
              <p className="text-xs text-slate-400 py-16 text-center">
                Select a buyer thread on the left to reply.
              </p>
            ) : (
              <>
                <div className="border-b border-slate-800 pb-3">
                  <h3 className="text-sm font-black text-white">
                    Thread — {activeThreadListingSlug}
                  </h3>
                  <p className="text-[11px] text-slate-400">ID: {selectedThreadId}</p>
                </div>

                <div className="h-72 overflow-y-auto space-y-2 pr-1">
                  {activeThreadMessages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`rounded-xl px-3.5 py-2.5 text-xs max-w-[85%] ${
                        msg.sender === 'admin'
                          ? 'ml-auto bg-amber-400/20 border border-amber-400/40 text-amber-100'
                          : 'bg-slate-950 border border-slate-800 text-white'
                      }`}
                    >
                      <div className="text-[10px] font-bold opacity-75 mb-0.5">
                        {msg.senderName}
                      </div>
                      <div>{msg.text}</div>
                    </div>
                  ))}
                </div>

                <form onSubmit={handleAdminReply} className="flex gap-2">
                  <input
                    value={adminReply}
                    onChange={(e) => setAdminReply(e.target.value)}
                    placeholder="Reply to buyer inquiry..."
                    className="flex-1 rounded-xl bg-slate-950 border border-slate-800 px-3.5 py-2.5 text-xs text-white"
                  />
                  <button
                    type="submit"
                    disabled={sendingReply}
                    className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold disabled:opacity-50 cursor-pointer"
                  >
                    Reply
                  </button>
                </form>

                {activeThreadListingSlug && (
                  <div className="pt-2 border-t border-slate-800">
                    <VenetiaChatRoom
                      listingSlug={activeThreadListingSlug}
                      listingName={activeThreadListingSlug}
                      isAdmin
                    />
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          <form
            onSubmit={handleSave}
            className="lg:col-span-3 rounded-2xl bg-slate-900/90 border border-slate-800 p-5 space-y-4"
          >
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>
                {CATEGORY_LABELS[category].title}:{' '}
                <strong className="text-amber-300">{categoryPageCount}</strong> total (
                {PAGE_SIZE} per page)
              </span>
              <span>ID: {selectedId}</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as VenetiaCategory)}
                className="rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-white"
              >
                {VENETIA_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {CATEGORY_LABELS[cat].title}
                  </option>
                ))}
              </select>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="App / account / item name"
                className="rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-white"
              />
              <input
                value={logo}
                onChange={(e) => setLogo(e.target.value)}
                placeholder="Fallback emoji"
                className="rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-white"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                value={priceKes}
                onChange={(e) => setPriceKes(e.target.value)}
                placeholder="Price (KES)"
                className="rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-white"
              />
              <input
                value={billing}
                onChange={(e) => setBilling(e.target.value)}
                placeholder="Billing / term"
                className="rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-white"
              />
            </div>

            <div className="rounded-xl bg-slate-950 border border-slate-800 p-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-bold text-amber-300">Upload Image (or URL)</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageFile}
                  className="text-[11px] text-white/80"
                />
              </div>
              <input
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://... or uploaded image data"
                className="w-full rounded-xl bg-slate-900 border border-slate-800 px-3 py-2 text-xs text-white"
              />
            </div>

            <input
              value={shortDesc}
              onChange={(e) => setShortDesc(e.target.value)}
              placeholder="Short card description"
              className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-white"
            />

            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Full description & details"
              className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-white"
            />

            <div className="flex flex-wrap gap-2">
              {ALL_PLATFORMS.map((platform) => {
                const active = platforms.includes(platform);
                return (
                  <button
                    key={platform}
                    type="button"
                    onClick={() => togglePlatform(platform)}
                    className={`px-3 py-1 rounded-full text-xs font-bold border cursor-pointer ${
                      active
                        ? 'bg-amber-400 text-slate-950 border-amber-300'
                        : 'bg-slate-950 text-white border-slate-800'
                    }`}
                  >
                    {platform}
                  </button>
                );
              })}
            </div>

            <textarea
              rows={4}
              value={installStepsText}
              onChange={(e) => setInstallStepsText(e.target.value)}
              placeholder="How to install / activate (one step per line)"
              className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-white"
            />

            <div className="flex gap-3">
              <button
                type="submit"
                disabled={saving}
                className="flex-1 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 py-2.5 text-xs font-extrabold disabled:opacity-50 cursor-pointer"
              >
                {saving ? 'Saving...' : 'Save Venetia Listing'}
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleDelete}
                className="px-4 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/40 text-rose-200 text-xs font-extrabold disabled:opacity-50 cursor-pointer"
              >
                Delete
              </button>
            </div>

            {savedNotice && (
              <p className="rounded-xl bg-emerald-500/15 border border-emerald-400/40 px-4 py-2 text-xs text-emerald-100">
                {savedNotice}
              </p>
            )}
          </form>

          <div className="lg:col-span-2 rounded-2xl bg-slate-900/90 border border-slate-800 p-4 space-y-3">
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setFilterCategory('all')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                  filterCategory === 'all'
                    ? 'bg-amber-400 text-slate-950 border-amber-300'
                    : 'bg-slate-950 text-slate-300 border-slate-800'
                }`}
              >
                All
              </button>
              {VENETIA_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setFilterCategory(cat)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                    filterCategory === cat
                      ? 'bg-amber-400 text-slate-950 border-amber-300'
                      : 'bg-slate-950 text-slate-300 border-slate-800'
                  }`}
                >
                  {CATEGORY_LABELS[cat].title}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                setSelectedId(`venetia-${Date.now()}`);
                setCategory(filterCategory === 'all' ? 'accounts' : filterCategory);
                setName('');
                setImageUrl('');
                setShortDesc('');
                setDescription('');
                setInstallStepsText('');
              }}
              className="w-full rounded-xl bg-white/10 hover:bg-white/15 py-2 text-xs font-bold cursor-pointer"
            >
              + New Listing
            </button>

            <div className="max-h-[540px] overflow-y-auto space-y-2 pr-1">
              {filteredListings.map((item) => (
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
                  <p className="text-sm font-bold text-white">
                    {item.logo} {item.name}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {CATEGORY_LABELS[item.category].title} &bull; KES {item.priceKes}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
