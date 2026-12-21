'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  FaCartShopping,
  FaMagnifyingGlass,
  FaSeedling,
  FaXmark,
} from 'react-icons/fa6';
import { ANIMAL_TYPES, FeedProductItem, formatKes } from './hayaFeedsData';

type Filter = 'All' | (typeof ANIMAL_TYPES)[number];

const FILTERS: Filter[] = ['All', ...ANIMAL_TYPES];

const inputClass =
  'w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 focus:border-emerald-500 focus:outline-none text-sm text-white placeholder:text-slate-500';

export default function HayaFeedsStore() {
  const [items, setItems] = useState<FeedProductItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<Filter>('All');
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState<Record<string, number>>({});

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    buyerName: '',
    buyerContact: '',
    deliveryArea: '',
    notes: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [orderCode, setOrderCode] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/haya-feeds/products', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active) return;
        setItems(Array.isArray(data?.products) ? data.products : []);
      })
      .catch(() => {
        if (active) setItems([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (filter !== 'All' && item.animalType !== filter) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.animalType.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
      );
    });
  }, [items, filter, search]);

  const setQty = (id: string, qty: number) => {
    const clamped = Math.max(0, Math.min(500, Math.floor(qty) || 0));
    setCart((prev) => {
      const next = { ...prev };
      if (clamped === 0) delete next[id];
      else next[id] = clamped;
      return next;
    });
  };

  const cartLines = items
    .filter((i) => cart[i.id])
    .map((i) => ({ item: i, quantity: cart[i.id] }));
  const cartCount = cartLines.reduce((sum, l) => sum + l.quantity, 0);
  const cartTotal = cartLines.reduce(
    (sum, l) => sum + l.item.pricePerBag * l.quantity,
    0
  );

  const submitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!form.buyerName.trim() || !form.buyerContact.trim()) {
      setFormError('Please enter your name and phone number or email.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/haya-feeds/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          items: cartLines.map((l) => ({
            productId: l.item.id,
            quantity: l.quantity,
          })),
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setOrderCode(data.order.orderCode);
        setCart({});
      } else {
        setFormError(data.error || 'Could not place your order.');
      }
    } catch {
      setFormError('Could not place your order. Please sign in again and retry.');
    } finally {
      setSubmitting(false);
    }
  };

  const closeForm = () => {
    setShowForm(false);
    setFormError(null);
    setOrderCode(null);
  };

  return (
    <section id="feeds" className="scroll-mt-20 space-y-5 pt-2 pb-24">
      <div className="border-b border-slate-900 pb-4 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-emerald-400 flex items-center gap-2">
            <FaSeedling /> Feed Catalogue
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white mt-1">
            Haya Feeds
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Choose your feeds by animal, add bags to your order and send a request.
          </p>
        </div>

        <div className="relative w-full md:w-72">
          <FaMagnifyingGlass className="text-xs text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search layers, dairy meal..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-900 border border-slate-800 focus:border-emerald-500 focus:outline-none text-xs text-white placeholder:text-slate-500"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`px-4 py-1.5 rounded-full text-xs font-bold border transition cursor-pointer ${
              filter === f
                ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-700'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-8 text-center text-xs text-slate-400">
          Loading feeds...
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-8 text-center text-xs text-slate-400">
          {items.length === 0
            ? 'No feeds have been published yet. Please check back soon.'
            : 'No feeds matched your filter. Try another animal or clear your search.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 items-start">
          {filtered.map((item) => {
            const qty = cart[item.id] ?? 0;
            return (
              <article
                key={item.id}
                className="rounded-2xl bg-slate-900/85 border border-slate-800 hover:border-emerald-500/40 overflow-hidden flex flex-col transition shadow-lg"
              >
                <div className="relative w-full aspect-[4/3] bg-slate-950 border-b border-slate-800/80 flex items-center justify-center overflow-hidden">
                  {item.imageUrl ? (
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="h-full w-full object-contain p-2"
                    />
                  ) : (
                    <FaSeedling className="text-4xl text-emerald-500/40" />
                  )}
                  {!item.inStock && (
                    <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-rose-500/15 border border-rose-500/40 text-[10px] font-bold text-rose-300">
                      Out of stock
                    </span>
                  )}
                </div>

                <div className="p-4 space-y-2 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-bold">
                      {item.animalType}
                    </span>
                    <span className="text-slate-400 font-medium">
                      {item.bagSizeKg} kg bag
                      {item.proteinPct !== null ? ` · ${item.proteinPct}% protein` : ''}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-white leading-snug">
                    {item.name}
                  </h3>
                  <p className="text-xs text-slate-400 line-clamp-3 leading-relaxed">
                    {item.description}
                  </p>
                </div>

                <div className="px-4 pb-4 pt-3 border-t border-slate-800/70 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-lg font-black text-white">
                      {formatKes(item.pricePerBag)}
                    </div>
                    <div className="text-[11px] text-slate-400">per bag</div>
                  </div>

                  {!item.inStock ? (
                    <span className="text-xs text-slate-500">Unavailable</span>
                  ) : qty === 0 ? (
                    <button
                      type="button"
                      onClick={() => setQty(item.id, 1)}
                      className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold transition cursor-pointer"
                    >
                      Add to order
                    </button>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setQty(item.id, qty - 1)}
                        aria-label="Remove one bag"
                        className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-bold transition cursor-pointer"
                      >
                        -
                      </button>
                      <input
                        type="number"
                        min={0}
                        max={500}
                        value={qty}
                        onChange={(e) => setQty(item.id, Number(e.target.value))}
                        className="w-14 h-8 text-center rounded-lg bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-emerald-500"
                      />
                      <button
                        type="button"
                        onClick={() => setQty(item.id, qty + 1)}
                        aria-label="Add one bag"
                        className="w-8 h-8 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold transition cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {cartCount > 0 && !showForm && (
        <div className="fixed bottom-0 inset-x-0 z-40 border-t border-emerald-500/30 bg-slate-950/95 backdrop-blur-md">
          <div className="max-w-6xl mx-auto px-6 py-3 flex items-center justify-between gap-4">
            <div className="text-sm text-slate-300">
              <span className="font-bold text-white">{cartCount}</span> bag
              {cartCount === 1 ? '' : 's'} ·{' '}
              <span className="font-bold text-white">{formatKes(cartTotal)}</span>
            </div>
            <button
              type="button"
              onClick={() => setShowForm(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-sm font-extrabold transition cursor-pointer"
            >
              <FaCartShopping /> Request order
            </button>
          </div>
        </div>
      )}

      {showForm && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={closeForm}
        >
          <div
            className="max-w-md w-full max-h-[90vh] overflow-y-auto rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <h3 className="text-xl font-extrabold text-white">
                {orderCode ? 'Order received' : 'Your order request'}
              </h3>
              <button
                type="button"
                onClick={closeForm}
                aria-label="Close"
                className="p-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-400 hover:text-white transition cursor-pointer"
              >
                <FaXmark />
              </button>
            </div>

            {orderCode ? (
              <div className="space-y-4 text-center">
                <p className="text-sm text-slate-300">
                  Thank you. Your order code is
                </p>
                <p className="text-2xl font-black text-emerald-400 tracking-wider">
                  {orderCode}
                </p>
                <p className="text-xs text-slate-400">
                  We will contact you to confirm your order, the delivery and the payment.
                </p>
                <button
                  type="button"
                  onClick={closeForm}
                  className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-sm font-extrabold transition cursor-pointer"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={submitOrder} className="space-y-3">
                <div className="rounded-xl bg-slate-950 border border-slate-800 divide-y divide-slate-800">
                  {cartLines.map((l) => (
                    <div
                      key={l.item.id}
                      className="flex items-center justify-between gap-3 p-3 text-xs"
                    >
                      <span className="text-slate-200">
                        {l.quantity} x {l.item.name}
                      </span>
                      <span className="font-bold text-white">
                        {formatKes(l.item.pricePerBag * l.quantity)}
                      </span>
                    </div>
                  ))}
                  <div className="flex items-center justify-between p-3 text-sm">
                    <span className="font-bold text-slate-300">Total</span>
                    <span className="font-black text-white">{formatKes(cartTotal)}</span>
                  </div>
                </div>

                <input
                  type="text"
                  placeholder="Your name"
                  value={form.buyerName}
                  onChange={(e) => setForm({ ...form, buyerName: e.target.value })}
                  className={inputClass}
                  required
                />
                <input
                  type="text"
                  placeholder="Phone number or email"
                  value={form.buyerContact}
                  onChange={(e) => setForm({ ...form, buyerContact: e.target.value })}
                  className={inputClass}
                  required
                />
                <input
                  type="text"
                  placeholder="Delivery area (optional)"
                  value={form.deliveryArea}
                  onChange={(e) => setForm({ ...form, deliveryArea: e.target.value })}
                  className={inputClass}
                />
                <textarea
                  placeholder="Notes (optional)"
                  rows={2}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  className={inputClass}
                />

                {formError && (
                  <p className="text-xs text-center text-rose-400">{formError}</p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-sm font-extrabold transition disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? 'Sending...' : 'Send order request'}
                </button>
                <p className="text-center text-[11px] text-slate-500">
                  No payment is taken now. We confirm everything with you first.
                </p>
              </form>
            )}
          </div>
        </div>
      )}
    </section>
  );
}