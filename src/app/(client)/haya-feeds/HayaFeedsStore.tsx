'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import PayButton from '@/components/PayButton';
import { ANIMAL_TYPES, FeedProductItem, formatKes } from './hayaFeedsData';

type Order = {
  id: string; orderCode: string; status: string; totalPrice: number;
  items: { id: string; productName: string; quantity: number }[];
};

const STEPS = ['PENDING', 'CONFIRMED', 'PAID', 'DELIVERED'];
const input = 'w-full rounded-xl border border-white/15 bg-slate-950 px-3 py-2.5 text-sm text-white focus:border-emerald-400 focus:outline-none';
const button = 'rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-extrabold text-slate-950 hover:bg-emerald-400 disabled:opacity-50';

export default function HayaFeedsStore() {
  const [items, setItems] = useState<FeedProductItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState<Record<string, number>>({});
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ buyerName: '', buyerContact: '', deliveryArea: '', notes: '' });
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadOrders = async () => {
    const res = await fetch('/api/haya-feeds/my-orders', { cache: 'no-store' });
    if (res.ok) setOrders((await res.json()).orders);
  };

  useEffect(() => {
    fetch('/api/haya-feeds/products', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => setItems(d.products ?? []))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
    loadOrders();
    const timer = setInterval(loadOrders, 30000);
    return () => clearInterval(timer);
  }, []);

  const setQty = (id: string, qty: number) => {
    setMessage('');
    setCart((prev) => {
      const next = { ...prev, [id]: Math.max(0, Math.min(500, Math.floor(qty) || 0)) };
      if (!next[id]) delete next[id];
      return next;
    });
  };

  const lines = items.filter((i) => cart[i.id]).map((item) => ({ item, quantity: cart[item.id] }));
  const count = lines.reduce((s, l) => s + l.quantity, 0);
  const total = lines.reduce((s, l) => s + l.quantity * l.item.pricePerBag, 0);
  const q = search.trim().toLowerCase();
  const shown = items.filter(
    (i) => (filter === 'All' || i.animalType === filter) &&
      `${i.name} ${i.animalType} ${i.description}`.toLowerCase().includes(q)
  );

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSending(true);
    try {
      const res = await fetch('/api/haya-feeds/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, items: lines.map((l) => ({ productId: l.item.id, quantity: l.quantity })) }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error);
      setCart({});
      setShowForm(false);
      setMessage(`Order ${data.order.orderCode} received. Follow its progress below.`);
      await loadOrders();
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : 'Could not place your order.');
    } finally {
      setSending(false);
    }
  };

  return (
    <section id="feeds" className="scroll-mt-20 space-y-5">
      <div className="text-center">
        <h2 className="text-3xl font-black text-white sm:text-4xl">Shop our feeds</h2>
        <p className="mt-1 text-sm text-white/75">Add bags, then request your order.</p>
      </div>

      <div className="rounded-2xl border border-emerald-400/40 bg-black/40 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-white">
            Your cart: <b>{count}</b> bag{count === 1 ? '' : 's'}, <b>{formatKes(total)}</b>
          </p>
          <button type="button" disabled={!count} onClick={() => setShowForm(true)} className={button}>
            Request order
          </button>
        </div>
        {message && <p className="mt-2 text-sm text-emerald-300">{message}</p>}
      </div>

      {orders.length > 0 && (
        <details className="rounded-2xl border border-white/10 bg-black/30 p-4" open>
          <summary className="cursor-pointer text-sm font-bold text-white">My orders ({orders.length})</summary>
          <div className="mt-3 max-h-64 space-y-3 overflow-y-auto">
            {orders.map((o) => (
              <div key={o.id} className="rounded-xl bg-black/30 p-3 text-xs text-white/80">
                <p><b className="text-white">{o.orderCode}</b> · {formatKes(o.totalPrice)}</p>
                <p>{o.items.map((i) => `${i.quantity} x ${i.productName}`).join(', ')}</p>
                {['PENDING', 'CONFIRMED'].includes(o.status) && <PayButton kind="feed" orderId={o.id} />}
                {o.status === 'CANCELLED' ? (
                  <p className="mt-2 font-bold text-rose-300">Cancelled</p>
                ) : (
                  <div className="mt-2 grid grid-cols-4 gap-1">
                    {STEPS.map((step, n) => (
                      <span key={step} className={`rounded-md py-1 text-center text-[10px] font-bold ${n <= STEPS.indexOf(o.status) ? 'bg-emerald-500 text-slate-950' : 'bg-white/10 text-white/50'}`}>
                        {step}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </details>
      )}

      <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search feeds..." className={input} />
      <div className="flex flex-wrap justify-center gap-2">
        {['All', ...ANIMAL_TYPES].map((f) => (
          <button key={f} type="button" onClick={() => setFilter(f)}
            className={`rounded-full border px-4 py-1.5 text-xs font-bold ${filter === f ? 'border-emerald-400 bg-emerald-500 text-slate-950' : 'border-white/15 bg-black/25 text-white/80'}`}>
            {f}
          </button>
        ))}
      </div>

      {shown.length === 0 && (
        <p className="text-center text-sm text-white/70">{loading ? 'Loading feeds...' : 'No feeds found.'}</p>
      )}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {shown.map((item) => {
          const qty = cart[item.id] ?? 0;
          return (
            <article key={item.id} className="flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-slate-950/70">
              {item.imageUrl && <img src={item.imageUrl} alt={item.name} className="h-44 w-full object-contain p-2" />}
              <div className="flex-1 space-y-1 p-4">
                <p className="text-[11px] text-emerald-300">
                  {item.animalType} · {item.bagSizeKg} kg{item.proteinPct !== null ? ` · ${item.proteinPct}% protein` : ''}
                </p>
                <h3 className="font-bold text-white">{item.name}</h3>
                <p className="line-clamp-3 text-xs text-slate-400">{item.description}</p>
              </div>
              <div className="flex items-center justify-between gap-2 border-t border-white/10 p-4">
                <b className="text-white">{formatKes(item.pricePerBag)}</b>
                {!item.inStock ? (
                  <span className="text-xs text-rose-300">Out of stock</span>
                ) : !qty ? (
                  <button type="button" onClick={() => setQty(item.id, 1)} className={button}>Add to order</button>
                ) : (
                  <div className="flex items-center gap-2 text-white">
                    <button type="button" aria-label="Remove one bag" onClick={() => setQty(item.id, qty - 1)} className="h-8 w-8 rounded-lg bg-slate-800">-</button>
                    <b>{qty}</b>
                    <button type="button" aria-label="Add one bag" onClick={() => setQty(item.id, qty + 1)} className="h-8 w-8 rounded-lg bg-emerald-500 text-slate-950">+</button>
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {count > 0 && !showForm && createPortal(
        <button type="button" onClick={() => setShowForm(true)} className={`${button} fixed bottom-4 right-4 z-40 shadow-2xl`}>
          Request order ({count}) · {formatKes(total)}
        </button>,
        document.body
      )}

      {showForm && createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <form onSubmit={submit} className="max-h-full w-full max-w-md space-y-3 overflow-y-auto rounded-2xl border border-white/10 bg-slate-900 p-5">
            <div className="flex justify-between text-white">
              <h3 className="text-lg font-bold">Your order</h3>
              <button type="button" onClick={() => setShowForm(false)} className="text-sm text-slate-400">Close</button>
            </div>
            {lines.map((l) => (
              <p key={l.item.id} className="text-xs text-slate-300">{l.quantity} x {l.item.name}: {formatKes(l.quantity * l.item.pricePerBag)}</p>
            ))}
            <p className="font-bold text-white">Total {formatKes(total)}</p>
            <input required placeholder="Your name" value={form.buyerName} onChange={(e) => setForm({ ...form, buyerName: e.target.value })} className={input} />
            <input required placeholder="Phone number or email" value={form.buyerContact} onChange={(e) => setForm({ ...form, buyerContact: e.target.value })} className={input} />
            <input placeholder="Delivery area (optional)" value={form.deliveryArea} onChange={(e) => setForm({ ...form, deliveryArea: e.target.value })} className={input} />
            <textarea placeholder="Notes (optional)" rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className={input} />
            {error && <p className="text-xs text-rose-400">{error}</p>}
            <button type="submit" disabled={sending || !count} className={`${button} w-full`}>
              {sending ? 'Sending...' : 'Send order request'}
            </button>
            <p className="text-center text-[11px] text-slate-500">No payment is taken yet.</p>
          </form>
        </div>,
        document.body
      )}
    </section>
  );
}