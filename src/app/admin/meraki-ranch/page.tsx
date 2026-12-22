'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';

type MerakiItem = {
  id: string;
  slug: string;
  section: string;
  title: string;
  tagline: string;
  story: string;
  imageUrl: string | null;
  galleryUrls: string[];
  unitLabel: string;
  priceKes: number;
  inStock: boolean;
};

type MerakiOrder = {
  id: string;
  orderCode: string;
  quantity: number;
  totalKes: number;
  buyerName: string;
  buyerContact: string;
  notes: string | null;
  status: string;
  createdAt: string;
  item: { slug: string; title: string; section: string; unitLabel: string };
};

type MerakiMessage = {
  id: string;
  senderName: string;
  senderEmail: string | null;
  channel: string;
  body: string;
  fromAdmin: boolean;
  createdAt: string;
};

// Same colours as the Meraki Ranch client pages.
const ADMIN_COLORS = ['#020617', '#052e22', '#064e3b'];

const field =
  'rounded-xl bg-slate-950/70 border border-white/10 placeholder:text-slate-500 focus:outline-none focus:border-emerald-400 px-3 py-2 text-xs text-white transition';

const panel = 'rounded-2xl bg-black/25 border border-white/10 backdrop-blur-sm';

export default function MerakiRanchAdminPage() {
  const [tab, setTab] = useState<'catalog' | 'orders' | 'inbox'>('catalog');
  const [items, setItems] = useState<MerakiItem[]>([]);
  const [orders, setOrders] = useState<MerakiOrder[]>([]);
  const [messages, setMessages] = useState<MerakiMessage[]>([]);
  const [statusMsg, setStatusMsg] = useState('');

  // Item editor state
  const [slug, setSlug] = useState('bananas');
  const [section, setSection] = useState<'category' | 'utility'>('category');
  const [title, setTitle] = useState('Ranch Bananas');
  const [tagline, setTagline] = useState('Sweet highland bunches harvested to order');
  const [story, setStory] = useState(
    'Grown on rich volcanic soil at Meraki Ranch, our bananas are pruned, mulched, and harvested at peak maturity for local households and bulk buyers.'
  );
  const [imageUrl, setImageUrl] = useState('');
  const [galleryText, setGalleryText] = useState('');
  const [unitLabel, setUnitLabel] = useState('bunch');
  const [priceKes, setPriceKes] = useState('350');
  const [inStock, setInStock] = useState(true);

  // Admin reply state
  const [replySlug, setReplySlug] = useState('bananas');
  const [replyBody, setReplyBody] = useState('');

  const loadAll = async () => {
    const [itemsRes, ordersRes, msgsRes] = await Promise.all([
      fetch('/api/meraki/items'),
      fetch('/api/meraki/orders'),
      fetch('/api/meraki/messages'),
    ]);
    if (itemsRes.ok) {
      const d = await itemsRes.json();
      setItems(d.items || []);
    }
    if (ordersRes.ok) {
      const d = await ordersRes.json();
      setOrders(d.orders || []);
    }
    if (msgsRes.ok) {
      const d = await msgsRes.json();
      setMessages(d.messages || []);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const pickItem = (item: MerakiItem) => {
    setSlug(item.slug);
    setSection(item.section === 'utility' ? 'utility' : 'category');
    setTitle(item.title);
    setTagline(item.tagline);
    setStory(item.story);
    setImageUrl(item.imageUrl || '');
    setGalleryText((item.galleryUrls || []).join('\n'));
    setUnitLabel(item.unitLabel);
    setPriceKes(String(item.priceKes));
    setInStock(item.inStock);
    setReplySlug(item.slug);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg('Saving item...');
    const galleryUrls = galleryText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    const res = await fetch('/api/meraki/items', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        slug,
        section,
        title,
        tagline,
        story,
        imageUrl: imageUrl.trim() || null,
        galleryUrls,
        unitLabel,
        priceKes: Number(priceKes) || 0,
        inStock,
      }),
    });

    if (res.ok) {
      setStatusMsg(`Saved "${title}" (/meraki-ranch/${slug}).`);
      loadAll();
    } else {
      setStatusMsg('Could not save item. Check API/DB logs.');
    }
  };

  const handleOrderStatus = async (id: string, nextStatus: string) => {
    const res = await fetch('/api/meraki/orders', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status: nextStatus }),
    });
    if (res.ok) {
      setStatusMsg(`Order marked ${nextStatus}.`);
      loadAll();
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyBody.trim()) return;
    const res = await fetch('/api/meraki/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        slug: replySlug,
        senderName: 'Meraki Ranch Admin',
        body: replyBody.trim(),
        fromAdmin: true,
      }),
    });
    if (res.ok) {
      setReplyBody('');
      setStatusMsg('Reply posted to client chat room.');
      loadAll();
    } else {
      const d = await res.json().catch(() => null);
      setStatusMsg(d?.error || 'Could not post the reply.');
    }
  };

  return (
    <div
      className="min-h-screen text-slate-100 overflow-x-hidden"
      style={{ backgroundColor: ADMIN_COLORS[0] }}
    >
      <SiteHeader
        initials="MR"
        nameFirst="Meraki"
        nameSecond="Admin"
        accent="emerald"
        backHref="/admin"
        backLabel="Back to Admin Hub"
        cta={{ href: '/meraki-ranch', label: 'View client side' }}
      />

      <main
        className="px-4 sm:px-8 py-8"
        style={{
          background: `linear-gradient(to bottom, ${ADMIN_COLORS[0]}, ${ADMIN_COLORS[1]}, ${ADMIN_COLORS[2]})`,
        }}
      >
        <div className="max-w-6xl mx-auto space-y-6 page-in">
          <h1 className="text-2xl sm:text-3xl font-black text-white">
            Meraki Ranch <span className="text-emerald-400">Admin Console</span>
          </h1>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <button
              type="button"
              onClick={() => setTab('catalog')}
              className={`p-4 rounded-2xl border text-left cursor-pointer transition ${
                tab === 'catalog'
                  ? 'bg-emerald-500/10 border-emerald-400'
                  : 'bg-black/25 border-white/10 hover:border-white/25'
              }`}
            >
              <p className="text-xs font-extrabold uppercase text-emerald-400">Slide 1</p>
              <p className="text-base font-black">Categories &amp; Utilities ({items.length})</p>
            </button>
            <button
              type="button"
              onClick={() => setTab('orders')}
              className={`p-4 rounded-2xl border text-left cursor-pointer transition ${
                tab === 'orders'
                  ? 'bg-emerald-500/10 border-emerald-400'
                  : 'bg-black/25 border-white/10 hover:border-white/25'
              }`}
            >
              <p className="text-xs font-extrabold uppercase text-amber-400">Slide 2</p>
              <p className="text-base font-black">Orders ({orders.length})</p>
            </button>
            <button
              type="button"
              onClick={() => setTab('inbox')}
              className={`p-4 rounded-2xl border text-left cursor-pointer transition ${
                tab === 'inbox'
                  ? 'bg-emerald-500/10 border-emerald-400'
                  : 'bg-black/25 border-white/10 hover:border-white/25'
              }`}
            >
              <p className="text-xs font-extrabold uppercase text-sky-400">Slide 3</p>
              <p className="text-base font-black">Chat &amp; Email Inbox ({messages.length})</p>
            </button>
          </div>

          {statusMsg && (
            <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-4 py-2.5 text-xs text-emerald-200">
              {statusMsg}
            </div>
          )}

          {tab === 'catalog' && (
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
              <form onSubmit={handleSaveItem} className={`lg:col-span-3 ${panel} p-5 space-y-3`}>
                <h2 className="text-sm font-extrabold uppercase text-emerald-400">
                  Category / Circular Utility Editor
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    required
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                    placeholder="slug (e.g. bananas)"
                    className={field}
                  />
                  <select
                    value={section}
                    onChange={(e) => setSection(e.target.value as 'category' | 'utility')}
                    className={field}
                  >
                    <option value="category">Section 1: Category</option>
                    <option value="utility">Section 2: Circular Utility</option>
                  </select>
                  <input
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Title"
                    className={field}
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    value={priceKes}
                    onChange={(e) => setPriceKes(e.target.value)}
                    placeholder="Price (KES)"
                    className={field}
                  />
                  <input
                    value={unitLabel}
                    onChange={(e) => setUnitLabel(e.target.value)}
                    placeholder="Unit (bunch, kg, tank)"
                    className={field}
                  />
                  <label className={`flex items-center gap-2 ${field}`}>
                    <input
                      type="checkbox"
                      checked={inStock}
                      onChange={(e) => setInStock(e.target.checked)}
                    />
                    Available / Toggle On
                  </label>
                </div>
                <input
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value)}
                  placeholder="Short tagline"
                  className={`w-full ${field}`}
                />
                <input
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="Cover Image URL (https://...)"
                  className={`w-full ${field}`}
                />
                <textarea
                  rows={2}
                  value={galleryText}
                  onChange={(e) => setGalleryText(e.target.value)}
                  placeholder="Extra gallery image URLs (one per line)"
                  className={`w-full ${field}`}
                />
                <textarea
                  rows={4}
                  value={story}
                  onChange={(e) => setStory(e.target.value)}
                  placeholder="Story / details shown on /meraki-ranch/[slug]"
                  className={`w-full ${field}`}
                />
                <button
                  type="submit"
                  className="w-full rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 py-2.5 text-xs font-extrabold cursor-pointer transition"
                >
                  Save Item &amp; Imagery
                </button>
              </form>

              <div className={`lg:col-span-2 ${panel} p-5 space-y-2.5`}>
                <h2 className="text-sm font-extrabold uppercase text-slate-300">Saved Items</h2>
                {items.length === 0 && (
                  <p className="text-xs text-white/60">
                    Nothing saved yet. Fill in the editor and press Save.
                  </p>
                )}
                {items.map((it) => (
                  <div
                    key={it.id}
                    className="rounded-xl bg-slate-950/60 border border-white/10 p-3 flex items-center justify-between gap-2"
                  >
                    <div>
                      <p className="text-sm font-bold">{it.title}</p>
                      <p className="text-[11px] text-white/60">
                        {it.section} &bull; KES {it.priceKes}/{it.unitLabel}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => pickItem(it)}
                        className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-300 text-[11px] font-bold cursor-pointer"
                      >
                        Edit
                      </button>
                      <Link
                        href={`/meraki-ranch/${it.slug}`}
                        className="px-2.5 py-1 rounded-lg bg-white/10 text-slate-200 text-[11px] font-bold"
                      >
                        Open
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'orders' && (
            <div className={`${panel} p-5 space-y-3`}>
              {orders.length === 0 ? (
                <p className="text-xs text-white/60">No Meraki orders yet.</p>
              ) : (
                orders.map((o) => (
                  <div
                    key={o.id}
                    className="rounded-xl bg-slate-950/60 border border-white/10 p-4 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-sm font-bold">
                        {o.orderCode} &mdash; {o.item.title} x{o.quantity} (KES {o.totalKes})
                      </p>
                      <p className="text-xs text-white/60">
                        {o.buyerName} ({o.buyerContact}) {o.notes ? `• ${o.notes}` : ''}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      {['PENDING', 'CONFIRMED', 'DELIVERED'].map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => handleOrderStatus(o.id, st)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition ${
                            o.status === st
                              ? 'bg-emerald-400 text-slate-950'
                              : 'bg-white/10 text-slate-300 hover:bg-white/15'
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'inbox' && (
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
              <div className={`lg:col-span-3 ${panel} p-5 space-y-2.5`}>
                {messages.length === 0 ? (
                  <p className="text-xs text-white/60">No client messages yet.</p>
                ) : (
                  messages.map((m) => (
                    <div
                      key={m.id}
                      className={`rounded-xl p-3 border text-xs ${
                        m.fromAdmin
                          ? 'bg-emerald-500/10 border-emerald-500/30'
                          : 'bg-slate-950/60 border-white/10'
                      }`}
                    >
                      <div className="flex justify-between text-[11px] text-white/60 mb-1">
                        <span className="font-bold text-slate-100">{m.senderName}</span>
                        <span>
                          {m.channel}
                          {m.senderEmail ? ` • ${m.senderEmail}` : ''}
                        </span>
                      </div>
                      <p className="text-white/85">{m.body}</p>
                    </div>
                  ))
                )}
              </div>

              <form onSubmit={handleSendReply} className={`lg:col-span-2 ${panel} p-5 space-y-3`}>
                <h2 className="text-sm font-extrabold uppercase text-sky-400">Reply to Client</h2>
                <input
                  value={replySlug}
                  onChange={(e) => setReplySlug(e.target.value)}
                  placeholder="Topic slug (e.g. bananas)"
                  className={`w-full ${field}`}
                />
                <textarea
                  rows={4}
                  value={replyBody}
                  onChange={(e) => setReplyBody(e.target.value)}
                  placeholder="Write reply to appear in client chat room..."
                  className={`w-full ${field}`}
                />
                <button
                  type="submit"
                  className="w-full rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 py-2 text-xs font-extrabold cursor-pointer transition"
                >
                  Send Reply
                </button>
              </form>
            </div>
          )}
        </div>
      </main>

      <SiteFooter name="Meraki Ranch Admin" background={ADMIN_COLORS[2]} />
    </div>
  );
}