'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import { Slide } from '@/components/Slide';

type Item = {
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

type Msg = {
  id: string;
  senderName: string;
  senderEmail: string | null;
  channel: string;
  body: string;
  fromAdmin: boolean;
  createdAt: string;
};

// Same colours as the Meraki Ranch page, so moving between them feels continuous.
const MR_COLORS = ['#020617', '#052e22', '#064e3b'];

const inputClass =
  'w-full rounded-xl bg-slate-950/70 border border-white/10 placeholder:text-slate-500 focus:outline-none focus:border-emerald-400 px-3 py-2 text-xs text-white transition';

export default function MerakiItemDetailPage() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug || 'bananas';

  const [item, setItem] = useState<Item | null>(null);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [buyerName, setBuyerName] = useState('');
  const [buyerContact, setBuyerContact] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState('');
  const [orderNotice, setOrderNotice] = useState('');

  const [senderName, setSenderName] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [chatBody, setChatBody] = useState('');

  const loadThread = async () => {
    const [itemRes, msgRes] = await Promise.all([
      fetch(`/api/meraki/items?slug=${encodeURIComponent(slug)}`),
      fetch(`/api/meraki/messages?slug=${encodeURIComponent(slug)}`),
    ]);
    if (itemRes.ok) {
      const d = await itemRes.json();
      setItem(d.item);
    }
    if (msgRes.ok) {
      const d = await msgRes.json();
      setMessages(d.messages || []);
    }
  };

  useEffect(() => {
    loadThread();
  }, [slug]);

  const submitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setOrderNotice('Submitting order...');
    const res = await fetch('/api/meraki/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slug, buyerName, buyerContact, quantity, notes }),
    });
    const d = await res.json();
    if (res.ok) {
      setOrderNotice(`Order ${d.order.orderCode} received (KES ${d.order.totalKes}).`);
      setBuyerName('');
      setBuyerContact('');
      setNotes('');
    } else {
      setOrderNotice(d.error || 'Could not place order.');
    }
  };

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatBody.trim()) return;
    const res = await fetch('/api/meraki/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        slug,
        senderName: senderName.trim() || 'Client',
        senderEmail: senderEmail.trim() || null,
        body: chatBody.trim(),
        fromAdmin: false,
      }),
    });
    if (res.ok) {
      setChatBody('');
      loadThread();
    }
  };

  const title = item?.title || slug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  const photos = [item?.imageUrl, ...(item?.galleryUrls || [])].filter(Boolean) as string[];

  return (
    <div
      className="min-h-screen text-slate-100 overflow-x-hidden"
      style={{ backgroundColor: MR_COLORS[0] }}
    >
      <SiteHeader
        initials="MR"
        nameFirst="Meraki"
        nameSecond="Ranch"
        accent="emerald"
        backHref="/meraki-ranch"
        backLabel="Back to Meraki Ranch"
        nav={[{ href: '#chat', label: 'Chat' }]}
        cta={{ href: '#order', label: 'Order' }}
      />

      <main>
        {/* Story */}
        <Slide compact from={MR_COLORS[0]} to={MR_COLORS[1]}>
          <section className="rounded-2xl bg-black/25 border border-white/10 backdrop-blur-sm p-6 space-y-4 max-w-5xl mx-auto">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-xs font-extrabold uppercase text-emerald-300">
                  {item?.section || 'Meraki Ranch'}
                </span>
                <h1 className="text-3xl sm:text-4xl font-black text-white">{title}</h1>
                <p className="text-sm text-white/70">
                  {item?.tagline || 'Freshly updated from Meraki Ranch.'}
                </p>
              </div>
              {item && (
                <div className="text-right">
                  <p className="text-xl font-black text-emerald-300">
                    KES {item.priceKes} / {item.unitLabel}
                  </p>
                  <p className="text-xs text-white/60">
                    {item.inStock ? 'Toggle Active • In Stock' : 'Currently Restocking'}
                  </p>
                </div>
              )}
            </div>

            {photos.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {photos.map((src, i) => (
                  <img
                    key={`${src}-${i}`}
                    src={src}
                    alt={`${title} ${i + 1}`}
                    className="w-full h-48 object-cover rounded-xl border border-white/10"
                  />
                ))}
              </div>
            )}

            <p className="text-sm text-white/85 leading-relaxed whitespace-pre-line">
              {item?.story ||
                'Our story for this category is being published in the Meraki Ranch Admin Console. You can still place an order or message us below.'}
            </p>
          </section>
        </Slide>

        {/* Order + chat */}
        <Slide compact from={MR_COLORS[1]} to={MR_COLORS[2]}>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 max-w-5xl mx-auto">
            {/* Order Form */}
            <form
              id="order"
              onSubmit={submitOrder}
              className="rounded-2xl bg-black/25 border border-white/10 backdrop-blur-sm p-6 space-y-3"
            >
              <h2 className="text-base font-black text-emerald-300">Place an Order</h2>
              <input
                required
                value={buyerName}
                onChange={(e) => setBuyerName(e.target.value)}
                placeholder="Your name"
                className={inputClass}
              />
              <input
                required
                value={buyerContact}
                onChange={(e) => setBuyerContact(e.target.value)}
                placeholder="Phone / WhatsApp or email"
                className={inputClass}
              />
              <input
                type="number"
                min={1}
                value={quantity}
                onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
                className={inputClass}
              />
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Delivery area or notes"
                className={inputClass}
              />
              <button
                type="submit"
                className="w-full rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 py-2.5 text-xs font-extrabold cursor-pointer transition"
              >
                Submit Order
              </button>
              {orderNotice && <p className="text-xs text-emerald-300">{orderNotice}</p>}
            </form>

            {/* Chat Room + Email Copy */}
            <div
              id="chat"
              className="rounded-2xl bg-black/25 border border-white/10 backdrop-blur-sm p-6 flex flex-col justify-between gap-4 scroll-mt-20"
            >
              <div className="space-y-2.5">
                <h2 className="text-base font-black text-sky-300">Chat Room &amp; Email Desk</h2>
                <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
                  {messages.length === 0 ? (
                    <p className="text-xs text-white/60">Start a conversation with Meraki Ranch.</p>
                  ) : (
                    messages.map((m) => (
                      <div
                        key={m.id}
                        className={`rounded-xl p-3 text-xs border ${
                          m.fromAdmin
                            ? 'bg-emerald-500/10 border-emerald-500/30'
                            : 'bg-slate-950/60 border-white/10'
                        }`}
                      >
                        <p className="font-bold text-slate-100">
                          {m.senderName}{' '}
                          <span className="text-[10px] font-normal text-white/50">
                            ({m.channel})
                          </span>
                        </p>
                        <p className="mt-0.5 text-white/85">{m.body}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <form onSubmit={sendMessage} className="space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <input
                    value={senderName}
                    onChange={(e) => setSenderName(e.target.value)}
                    placeholder="Your name"
                    className={inputClass}
                  />
                  <input
                    type="email"
                    value={senderEmail}
                    onChange={(e) => setSenderEmail(e.target.value)}
                    placeholder="Email (optional, notifies admin)"
                    className={inputClass}
                  />
                </div>
                <div className="flex gap-2">
                  <input
                    required
                    value={chatBody}
                    onChange={(e) => setChatBody(e.target.value)}
                    placeholder="Ask about harvest dates, pricing, bulk orders..."
                    className={`flex-1 ${inputClass}`}
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 text-xs font-extrabold cursor-pointer transition"
                  >
                    Send
                  </button>
                </div>
              </form>
            </div>
          </div>
        </Slide>
      </main>

      <SiteFooter name="Meraki Ranch" background={MR_COLORS[2]} />
    </div>
  );
}