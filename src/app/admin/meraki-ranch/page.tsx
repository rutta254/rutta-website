'use client';

import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import Link from 'next/link';
import { CATEGORIES, type MerakiItem } from '@/lib/merakiRanchData';

type Order = {
  id: string; orderCode: string; quantity: number; totalKes: number; status: string;
  buyerName: string; buyerContact: string; notes: string | null; item: { title: string };
};

const field = 'w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-sm text-white';
const six = (a: string[] = []) => Array.from({ length: 6 }, (_, i) => a[i] ?? '');

const blank = (slug: string): MerakiItem => ({
  slug, tagline: '', story: '', imageUrl: '', galleryUrls: six(), varietyNames: six(),
  cycleSteps: [], unitLabel: 'unit', priceKes: 0, inStock: true,
});

export default function MerakiAdminPage() {
  const [items, setItems] = useState<MerakiItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [form, setForm] = useState<MerakiItem>(blank('bananas'));
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const fill = (slug: string, list: MerakiItem[]) => {
    const found = list.find((i) => i.slug === slug);
    setForm(found ? { ...found, galleryUrls: six(found.galleryUrls), varietyNames: six(found.varietyNames) } : blank(slug));
  };

  const loadOrders = async () => {
    const res = await fetch('/api/meraki/orders', { cache: 'no-store' });
    if (res.ok) setOrders((await res.json()).orders);
  };

  useEffect(() => {
    fetch('/api/meraki/items', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => { setItems(d.items); fill('bananas', d.items); });
    loadOrders();
  }, []);

  const upload = async (e: ChangeEvent<HTMLInputElement>, index: number) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    setMessage('Uploading...');
    const body = new FormData();
    body.append('file', file);
    const res = await fetch('/api/cloudmo/upload', { method: 'POST', body });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      setForm((f) => index < 0
        ? { ...f, imageUrl: data.url }
        : { ...f, galleryUrls: f.galleryUrls.map((u, i) => (i === index ? data.url : u)) });
    }
    setMessage(res.ok ? 'Uploaded. Now click Save.' : data.error || 'Upload failed.');
    setBusy(false);
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/meraki/items', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    if (!res.ok) return setMessage('Could not save.');
    const { item } = await res.json();
    setItems((list) => [...list.filter((i) => i.slug !== item.slug), item]);
    setMessage('Saved.');
  };

  const updateOrder = async (o: Order, status: string) => {
    const res = await fetch('/api/meraki/orders', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: o.id, status, totalKes: o.totalKes }),
    });
    setMessage(res.ok ? `${o.orderCode}: ${status}` : 'Could not update the order.');
    await loadOrders();
  };

  return (
    <div className="min-h-screen bg-slate-950 px-4 py-6 text-slate-100">
      <div className="mx-auto max-w-4xl space-y-5">
        <Link href="/admin" className="text-sm text-emerald-300">&larr; Back to Admin</Link>
        <h1 className="text-2xl font-black">Meraki Ranch Admin</h1>
        {message && <p className="sticky top-2 rounded-lg bg-emerald-900 p-2 text-sm">{message}</p>}

        <form onSubmit={save} className="space-y-3 rounded-2xl border border-white/10 bg-slate-900 p-5">
          <select aria-label="Category" value={form.slug} onChange={(e) => fill(e.target.value, items)} className={field}>
            {CATEGORIES.map((c) => <option key={c.slug} value={c.slug}>{c.title}</option>)}
            <option value="ranch-cover">Page background photo</option>
          </select>

          <label className="block text-xs">Cover photo
            <input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={(e) => upload(e, -1)} className="block" />
          </label>
          {form.imageUrl && <img src={form.imageUrl} alt="" className="h-24 rounded-lg object-cover" />}

          <input placeholder="Short tagline" value={form.tagline} onChange={(e) => setForm({ ...form, tagline: e.target.value })} className={field} />
          <textarea rows={3} placeholder="Description" value={form.story} onChange={(e) => setForm({ ...form, story: e.target.value })} className={field} />
          <div className="grid gap-2 sm:grid-cols-2">
            <label className="text-xs">Price (KES)
              <input type="number" min={0} value={form.priceKes} onChange={(e) => setForm({ ...form, priceKes: Number(e.target.value) })} className={field} />
            </label>
            <label className="text-xs">Unit (bunch, tray, animal)
              <input value={form.unitLabel} onChange={(e) => setForm({ ...form, unitLabel: e.target.value })} className={field} />
            </label>
          </div>
          <label className="flex gap-2 text-sm">
            <input type="checkbox" checked={form.inStock} onChange={(e) => setForm({ ...form, inStock: e.target.checked })} /> Available to order
          </label>

          <div className="grid gap-3 sm:grid-cols-3">
            {form.galleryUrls.map((url, i) => (
              <div key={i} className="space-y-2 rounded-lg border border-white/10 p-2">
                <input placeholder={`Variety ${i + 1} name`} value={form.varietyNames[i]} className={field}
                  onChange={(e) => setForm({ ...form, varietyNames: form.varietyNames.map((n, x) => (x === i ? e.target.value : n)) })} />
                {url && <img src={url} alt="" className="h-20 w-full rounded object-cover" />}
                <input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={(e) => upload(e, i)} className="w-full text-xs" />
              </div>
            ))}
          </div>

          <textarea rows={4} placeholder="Seedling to harvest steps, one per line" value={form.cycleSteps.join('\n')}
            onChange={(e) => setForm({ ...form, cycleSteps: e.target.value.split('\n') })} className={field} />
          <button type="submit" disabled={busy} className="rounded-lg bg-emerald-400 px-5 py-2 text-sm font-bold text-slate-950">Save</button>
        </form>

        <section className="space-y-3">
          <h2 className="text-lg font-bold">Orders ({orders.length})</h2>
          {orders.map((o) => (
            <div key={o.id} className="space-y-2 rounded-xl border border-white/10 bg-slate-900 p-3 text-sm">
              <p><b>{o.orderCode}</b> · {o.quantity} x {o.item.title} · {o.status}</p>
              <p className="text-xs text-slate-400">{o.buyerName} ({o.buyerContact}) {o.notes}</p>
              <label className="block text-xs">Total to charge (KES)
                <input type="number" min={0} value={o.totalKes} className={field}
                  onChange={(e) => setOrders((list) => list.map((x) => (x.id === o.id ? { ...x, totalKes: Number(e.target.value) } : x)))} />
              </label>
              <div className="flex flex-wrap gap-2">
                {['CONFIRMED', 'PAID', 'DELIVERED', 'CANCELLED'].map((s) => (
                  <button key={s} type="button" onClick={() => updateOrder(o, s)} className="rounded-lg bg-white/10 px-3 py-1 text-xs font-bold">{s}</button>
                ))}
              </div>
            </div>
          ))}
        </section>
      </div>
    </div>
  );
}