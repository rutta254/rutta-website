'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  ANIMAL_TYPES,
  FeedProductItem,
  formatKes,
} from '@/app/(client)/haya-feeds/hayaFeedsData';

type OrderItem = {
  id: string;
  productName: string;
  unitPrice: number;
  quantity: number;
};

type Order = {
  id: string;
  orderCode: string;
  buyerName: string;
  buyerContact: string;
  deliveryArea: string | null;
  notes: string | null;
  status: string;
  totalPrice: number;
  createdAt: string;
  items: OrderItem[];
};

type FormState = {
  name: string;
  animalType: string;
  description: string;
  pricePerBag: string;
  bagSizeKg: string;
  proteinPct: string;
  sortOrder: string;
  inStock: boolean;
  imageUrl: string;
};

type Notice = { kind: 'ok' | 'err'; text: string } | null;

const STATUSES = ['PENDING', 'CONFIRMED', 'PAID', 'DELIVERED', 'CANCELLED'];
const MAX_IMAGE_BYTES = 400 * 1024;

const emptyForm: FormState = {
  name: '',
  animalType: ANIMAL_TYPES[0],
  description: '',
  pricePerBag: '',
  bagSizeKg: '70',
  proteinPct: '',
  sortOrder: '0',
  inStock: true,
  imageUrl: '',
};

const inputClass =
  'w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-white focus:outline-none focus:border-lime-400 text-sm';

const statusColor: Record<string, string> = {
  PENDING: 'text-amber-300',
  CONFIRMED: 'text-cyan-300',
  DELIVERED: 'text-emerald-300',
  CANCELLED: 'text-rose-300',
};

export default function FeedsAdminPanel() {
  const [tab, setTab] = useState<'products' | 'orders'>('products');
  const [products, setProducts] = useState<FeedProductItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);

  // 'new' = adding a product, an id = editing that product, null = closed
  const [editing, setEditing] = useState<string | 'new' | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [fileInputKey, setFileInputKey] = useState(0);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const [pRes, oRes] = await Promise.all([
        fetch('/api/haya-feeds/products', { cache: 'no-store' }),
        fetch('/api/haya-feeds/orders', { cache: 'no-store' }),
      ]);
      if (pRes.ok) {
        const data = await pRes.json();
        setProducts(Array.isArray(data.products) ? data.products : []);
      }
      if (oRes.ok) {
        const data = await oRes.json();
        setOrders(Array.isArray(data.orders) ? data.orders : []);
      }
      if (!pRes.ok && !oRes.ok) {
        setNotice({ kind: 'err', text: 'Could not load feeds data. Please refresh the page.' });
      }
    } catch {
      setNotice({ kind: 'err', text: 'Could not load feeds data. Please refresh the page.' });
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const startNew = () => {
    setForm(emptyForm);
    setFileInputKey((k) => k + 1);
    setEditing('new');
    setNotice(null);
  };

  const startEdit = (p: FeedProductItem) => {
    setForm({
      name: p.name,
      animalType: p.animalType,
      description: p.description,
      pricePerBag: String(p.pricePerBag),
      bagSizeKg: String(p.bagSizeKg),
      proteinPct: p.proteinPct !== null ? String(p.proteinPct) : '',
      sortOrder: String(p.sortOrder),
      inStock: p.inStock,
      imageUrl: p.imageUrl ?? '',
    });
    setFileInputKey((k) => k + 1);
    setEditing(p.id);
    setNotice(null);
  };

  const handleImage = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setNotice({ kind: 'err', text: 'Please choose an image file.' });
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setNotice({ kind: 'err', text: 'Image is too large. Please use one under 400 KB.' });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setForm((prev) => ({ ...prev, imageUrl: reader.result as string }));
        setNotice(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const saveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);

    const pricePerBag = Number(form.pricePerBag);
    const bagSizeKg = Number(form.bagSizeKg);

    if (
      !form.name.trim() ||
      !form.description.trim() ||
      !(pricePerBag > 0) ||
      !(bagSizeKg > 0)
    ) {
      setNotice({ kind: 'err', text: 'Name, description, price and bag size are required.' });
      return;
    }

    setSaving(true);
    try {
      const isCreate = editing === 'new';
      const payload = {
        ...(isCreate ? {} : { id: editing }),
        name: form.name.trim(),
        animalType: form.animalType,
        description: form.description.trim(),
        pricePerBag,
        bagSizeKg,
        proteinPct: form.proteinPct.trim(),
        sortOrder: Number(form.sortOrder) || 0,
        inStock: form.inStock,
        imageUrl: form.imageUrl,
      };

      const res = await fetch('/api/haya-feeds/products', {
        method: isCreate ? 'POST' : 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));

      if (res.ok) {
        setNotice({ kind: 'ok', text: isCreate ? 'Product added.' : 'Product updated.' });
        setEditing(null);
        await load();
      } else {
        setNotice({ kind: 'err', text: data.error || 'Could not save the product.' });
      }
    } catch {
      setNotice({ kind: 'err', text: 'Something went wrong. Please try again.' });
    } finally {
      setSaving(false);
    }
  };

  const removeProduct = async (p: FeedProductItem) => {
    if (!window.confirm(`Delete "${p.name}"? Past orders keep their details.`)) return;
    try {
      const res = await fetch(`/api/haya-feeds/products?id=${encodeURIComponent(p.id)}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setNotice({ kind: 'ok', text: 'Product deleted.' });
        await load();
      } else {
        const data = await res.json().catch(() => ({}));
        setNotice({ kind: 'err', text: data.error || 'Could not delete the product.' });
      }
    } catch {
      setNotice({ kind: 'err', text: 'Something went wrong. Please try again.' });
    }
  };

  const toggleStock = async (p: FeedProductItem) => {
    try {
      const res = await fetch('/api/haya-feeds/products', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: p.id, inStock: !p.inStock }),
      });
      if (res.ok) {
        setProducts((prev) =>
          prev.map((item) => (item.id === p.id ? { ...item, inStock: !p.inStock } : item))
        );
      } else {
        setNotice({ kind: 'err', text: 'Could not update stock status.' });
      }
    } catch {
      setNotice({ kind: 'err', text: 'Something went wrong. Please try again.' });
    }
  };

  const setStatus = async (order: Order, status: string) => {
    const previousStatus = order.status;
    setOrders((prev) => prev.map((o) => (o.id === order.id ? { ...o, status } : o)));
    try {
      const res = await fetch('/api/haya-feeds/orders', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: order.id, status }),
      });
      if (!res.ok) {
        setOrders((prev) =>
          prev.map((o) => (o.id === order.id ? { ...o, status: previousStatus } : o))
        );
        setNotice({ kind: 'err', text: 'Could not update the order status.' });
      }
    } catch {
      setOrders((prev) =>
        prev.map((o) => (o.id === order.id ? { ...o, status: previousStatus } : o))
      );
      setNotice({ kind: 'err', text: 'Something went wrong. Please try again.' });
    }
  };

  if (!loaded) {
    return <p className="text-center text-sm text-slate-500">Loading feeds...</p>;
  }

  const pending = orders.filter((o) => o.status === 'PENDING').length;

  const subTab = (active: boolean) =>
    `px-4 py-2 rounded-lg text-xs font-bold border transition cursor-pointer ${
      active
        ? 'bg-lime-400 text-slate-950 border-lime-300'
        : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700'
    }`;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab('products')}
            className={subTab(tab === 'products')}
          >
            Products ({products.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('orders')}
            className={subTab(tab === 'orders')}
          >
            Orders ({orders.length}
            {pending > 0 ? `, ${pending} pending` : ''})
          </button>
        </div>
        {notice && (
          <span
            role="status"
            aria-live="polite"
            className={`text-xs ${notice.kind === 'err' ? 'text-rose-400' : 'text-lime-300'}`}
          >
            {notice.text}
          </span>
        )}
      </div>

      {tab === 'products' && (
        <div className="space-y-4">
          {editing === null && (
            <button
              type="button"
              onClick={startNew}
              className="px-4 py-2 rounded-lg bg-lime-400 hover:bg-lime-300 text-slate-950 font-bold text-sm transition cursor-pointer"
            >
              + Add product
            </button>
          )}

          {editing !== null && (
            <form
              onSubmit={saveProduct}
              className="rounded-xl bg-slate-950 border border-slate-800 p-4 space-y-3"
            >
              <h3 className="text-sm font-bold text-lime-300">
                {editing === 'new' ? 'Add a product' : 'Edit product'}
              </h3>

              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  placeholder="Product name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className={inputClass}
                  required
                />
                <select
                  value={form.animalType}
                  onChange={(e) => setForm({ ...form, animalType: e.target.value })}
                  className={inputClass}
                >
                  {ANIMAL_TYPES.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={1}
                  placeholder="Price per bag (KES)"
                  value={form.pricePerBag}
                  onChange={(e) => setForm({ ...form, pricePerBag: e.target.value })}
                  className={inputClass}
                  required
                />
                <input
                  type="number"
                  min={1}
                  placeholder="Bag size (kg)"
                  value={form.bagSizeKg}
                  onChange={(e) => setForm({ ...form, bagSizeKg: e.target.value })}
                  className={inputClass}
                  required
                />
                <input
                  type="number"
                  step="0.1"
                  min={0}
                  placeholder="Protein % (optional)"
                  value={form.proteinPct}
                  onChange={(e) => setForm({ ...form, proteinPct: e.target.value })}
                  className={inputClass}
                />
                <input
                  type="number"
                  min={0}
                  placeholder="Display order (0 = first)"
                  value={form.sortOrder}
                  onChange={(e) => setForm({ ...form, sortOrder: e.target.value })}
                  className={inputClass}
                />
              </div>

              <textarea
                placeholder="Description"
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className={inputClass}
                required
              />

              <div className="flex flex-wrap items-center gap-4">
                <label className="flex items-center gap-2 text-sm text-slate-300">
                  <input
                    type="checkbox"
                    checked={form.inStock}
                    onChange={(e) => setForm({ ...form, inStock: e.target.checked })}
                  />
                  In stock
                </label>

                <label className="text-xs text-slate-400">
                  Picture (under 400 KB){' '}
                  <input
                    key={fileInputKey}
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleImage(e.target.files?.[0])}
                    className="text-xs"
                  />
                </label>

                {form.imageUrl && (
                  <div className="flex items-center gap-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={form.imageUrl}
                      alt="Preview"
                      className="h-12 w-12 rounded-lg object-contain bg-slate-900 border border-slate-800"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setForm({ ...form, imageUrl: '' });
                        setFileInputKey((k) => k + 1);
                      }}
                      className="text-xs text-rose-400 hover:underline"
                    >
                      Remove picture
                    </button>
                  </div>
                )}
              </div>

              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-lg bg-lime-400 hover:bg-lime-300 text-slate-950 font-bold text-sm transition disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Save product'}
                </button>
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-bold transition"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          <div className="rounded-xl bg-slate-950 border border-slate-800 divide-y divide-slate-800">
            {products.length === 0 && (
              <p className="p-4 text-sm text-slate-500">No products yet.</p>
            )}
            {products.map((p) => (
              <div
                key={p.id}
                className="p-3 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-slate-100">
                    {p.name}{' '}
                    <span className="text-xs font-normal text-slate-500">
                      {p.animalType}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500">
                    {formatKes(p.pricePerBag)} per {p.bagSizeKg} kg bag
                    {p.proteinPct !== null ? ` · ${p.proteinPct}% protein` : ''}
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => toggleStock(p)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition ${
                      p.inStock
                        ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                        : 'bg-rose-500/10 text-rose-300 border-rose-500/30'
                    }`}
                  >
                    {p.inStock ? 'In stock' : 'Out of stock'}
                  </button>
                  <button
                    type="button"
                    onClick={() => startEdit(p)}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => removeProduct(p)}
                    className="px-3 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 text-xs font-bold transition"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'orders' && (
        <div className="rounded-xl bg-slate-950 border border-slate-800 divide-y divide-slate-800">
          {orders.length === 0 && (
            <p className="p-4 text-sm text-slate-500">No orders yet.</p>
          )}
          {orders.map((o) => (
            <div key={o.id} className="p-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-sm font-bold text-slate-100">
                  {o.orderCode}{' '}
                  <span className="text-xs font-normal text-slate-500">
                    {new Date(o.createdAt).toLocaleString()}
                  </span>
                </div>
                <select
                  value={o.status}
                  onChange={(e) => setStatus(o, e.target.value)}
                  className={`px-2 py-1 rounded-lg bg-slate-900 border border-slate-800 text-xs font-bold ${
                    statusColor[o.status] ?? 'text-slate-300'
                  }`}
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div className="text-xs text-slate-400">
                {o.buyerName} · {o.buyerContact}
                {o.deliveryArea ? ` · ${o.deliveryArea}` : ''}
              </div>

              <ul className="text-xs text-slate-300 space-y-0.5">
                {o.items.map((i) => (
                  <li key={i.id}>
                    {i.quantity} x {i.productName} ({formatKes(i.unitPrice)} each)
                  </li>
                ))}
              </ul>

              {o.notes && (
                <div className="text-xs text-slate-500">Notes: {o.notes}</div>
              )}

              <div className="text-sm font-black text-white">
                Total {formatKes(o.totalPrice)}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
