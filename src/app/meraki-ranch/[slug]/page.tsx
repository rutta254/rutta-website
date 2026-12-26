'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useParams } from 'next/navigation';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import MerakiOrders from '@/components/MerakiOrders';
import { CATEGORIES, type MerakiItem } from '@/lib/merakiRanchData';

const field = 'w-full rounded-xl border border-white/15 bg-slate-950 px-3.5 py-2.5 text-sm text-white';

export default function MerakiCategoryPage() {
  const { slug } = useParams<{ slug: string }>();
  const category = CATEGORIES.find((c) => c.slug === slug);
  const [item, setItem] = useState<MerakiItem>();
  const [open, setOpen] = useState(0);
  const [form, setForm] = useState({ buyerName: '', buyerContact: '', quantity: 1, notes: '' });
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(0);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch('/api/meraki/items', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => setItem(d.items?.find((i: MerakiItem) => i.slug === slug)))
      .catch(() => {});
  }, [slug]);

  if (!category) return <p className="p-10 text-center text-white">Category not found.</p>;

  const varieties = Array.from({ length: 6 }, (_, i) => ({
    name: item?.varietyNames[i] || `${category.title} ${i + 1}`,
    image: item?.galleryUrls[i] || '',
  }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const res = await fetch('/api/meraki/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, slug, variety: varieties[open].name }),
    });
    const data = await res.json().catch(() => ({}));
    setMessage(res.ok ? `Inquiry ${data.orderCode} sent. We will confirm it.` : data.error || 'Could not send.');
    if (res.ok) setSent((n) => n + 1);
    setBusy(false);
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-950 text-slate-100">
      <SiteHeader initials="MR" nameFirst="Meraki" nameSecond={category.title} accent="emerald" backHref="/meraki-ranch" backLabel="Meraki Ranch" />

      <main className="flex-1 space-y-8 bg-gradient-to-b from-emerald-950 via-teal-950 to-slate-950 px-4 py-10 sm:px-8">
        <header className="mx-auto max-w-3xl text-center">
          <h1 className="text-4xl font-black text-white">{category.title}</h1>
          <p className="mt-2 text-sm text-white/80">{item?.story}</p>
        </header>

        <section className="mx-auto max-w-5xl space-y-4">
          <h2 className="text-center text-lg font-black text-amber-300">Varieties &amp; Produce</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {varieties.map((v, i) => (
              <button key={i} type="button" onClick={() => setOpen(i)} className={`overflow-hidden rounded-xl border bg-black/30 ${open === i ? 'border-emerald-300' : 'border-white/15'}`}>
                {v.image ? <img src={v.image} alt={v.name} className="aspect-[4/3] w-full object-cover" /> : <div className="flex aspect-[4/3] items-center justify-center text-xs text-white/40">Photo coming soon</div>}
                <p className="p-2 text-sm font-bold">{v.name}</p>
              </button>
            ))}
          </div>
          {varieties[open].image && <img src={varieties[open].image} alt={varieties[open].name} className="mx-auto max-h-[28rem] rounded-2xl object-contain" />}
        </section>

        {!!item?.cycleSteps.length && (
          <section className="mx-auto max-w-3xl rounded-2xl border border-white/15 bg-black/35 p-6">
            <h2 className="mb-3 text-lg font-black text-amber-300">Seedling to Harvest</h2>
            <ol className="list-decimal space-y-1 pl-5 text-sm">{item.cycleSteps.map((s, i) => <li key={i}>{s}</li>)}</ol>
          </section>
        )}

        <form onSubmit={submit} className="mx-auto max-w-3xl space-y-3 rounded-2xl border border-emerald-400/30 bg-black/40 p-6">
          <h2 className="text-lg font-black text-white">Supply &amp; Order Inquiry: {varieties[open].name}</h2>
          {!!item?.priceKes && <p className="text-xs text-amber-300">Guide price: KES {item.priceKes.toLocaleString()} per {item.unitLabel}</p>}
          <input required placeholder="Your name or business" value={form.buyerName} onChange={(e) => setForm({ ...form, buyerName: e.target.value })} className={field} />
          <input required placeholder="Phone or email" value={form.buyerContact} onChange={(e) => setForm({ ...form, buyerContact: e.target.value })} className={field} />
          <input type="number" min={1} aria-label="Quantity" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })} className={field} />
          <textarea rows={2} placeholder="Delivery location or notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className={field} />
          <button type="submit" disabled={busy || item?.inStock === false} className="rounded-xl bg-emerald-400 px-5 py-2.5 text-sm font-extrabold text-slate-950 disabled:opacity-50">
            {item?.inStock === false ? 'Not available yet' : busy ? 'Sending...' : 'Send inquiry'}
          </button>
          {message && <p className="text-sm text-emerald-200">{message}</p>}
        </form>

        <MerakiOrders refresh={sent} />
      </main>

      <SiteFooter name="Meraki Ranch" background="#020617" />
    </div>
  );
}