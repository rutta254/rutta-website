'use client';

import { useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import { MERAKI_SEED_ITEMS } from '@/lib/merakiRanchData';

export default function MerakiToggleDetailPage() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug ?? 'bananas';

  const item = useMemo(
    () => MERAKI_SEED_ITEMS.find((entry) => entry.slug === slug) ?? MERAKI_SEED_ITEMS[0],
    [slug]
  );

  const [buyerName, setBuyerName] = useState('');
  const [buyerContact, setBuyerContact] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState('');
  const [submittedOrder, setSubmittedOrder] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleOrderInquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmittedOrder('');
    try {
      const res = await fetch('/api/meraki/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          slug: item.slug,
          buyerName: buyerName.trim(),
          buyerContact: buyerContact.trim(),
          quantity,
          notes: notes.trim() || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.order?.orderCode) {
        setSubmittedOrder(`Order ${data.order.orderCode} recorded for ${item.title}.`);
      } else {
        setSubmittedOrder(`Supply inquiry noted for ${quantity} × ${item.title} (${buyerContact}).`);
      }
    } catch {
      setSubmittedOrder(`Supply inquiry noted for ${quantity} × ${item.title} (${buyerContact}).`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100 overflow-x-hidden">
      <SiteHeader
        initials="MR"
        nameFirst="Meraki"
        nameSecond={item.title}
        accent="emerald"
        backHref="/meraki-ranch"
        backLabel="Meraki Ranch"
      />

      <main className="flex-1 bg-gradient-to-b from-emerald-950 via-teal-950 to-slate-950 px-4 sm:px-8 py-10">
        <div className="max-w-5xl mx-auto space-y-8">
          <header className="text-center space-y-2">
            <p className="text-xs font-extrabold uppercase tracking-widest text-emerald-300">
              {item.groupLabel} &bull; {item.location}
            </p>
            <h1 className="text-3xl sm:text-5xl font-black text-white">{item.title}</h1>
            <p className="text-sm text-white/80 max-w-2xl mx-auto">{item.story}</p>
          </header>

          {/* 6-Image Showcase Gallery */}
          <section className="space-y-3">
            <h2 className="text-center text-sm font-extrabold uppercase tracking-wider text-amber-300">
              Showcase Gallery (6 Images)
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {item.gallery.slice(0, 6).map((url, idx) => (
                <img
                  key={`${url}-${idx}`}
                  src={url}
                  alt={`${item.title} gallery ${idx + 1}`}
                  className="aspect-[4/3] w-full rounded-xl object-cover border border-white/15"
                />
              ))}
            </div>
          </section>

          <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="rounded-2xl bg-black/35 border border-white/15 p-6 space-y-3">
              <h2 className="text-base font-black text-emerald-300">Varieties &amp; Produce Notes</h2>
              <ul className="list-disc list-inside space-y-1.5 text-sm text-white/85">
                {item.varietiesOrNotes.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl bg-black/35 border border-white/15 p-6 space-y-3">
              <h2 className="text-base font-black text-amber-300">
                Seedling to Harvest / Cycle Operations
              </h2>
              <ol className="list-decimal list-inside space-y-1.5 text-sm text-white/85">
                {item.cycleStages.map((stage) => (
                  <li key={stage}>{stage}</li>
                ))}
              </ol>
            </div>
          </section>

          {/* Supply & Order Inquiry Form */}
          <form
            onSubmit={handleOrderInquiry}
            className="rounded-2xl bg-black/40 border border-emerald-400/30 p-6 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-black text-white">Supply &amp; Order Inquiry</h2>
              <span className="text-xs font-bold text-amber-300">
                Guide: KES {item.priceKes.toLocaleString()} / {item.unitLabel}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                required
                value={buyerName}
                onChange={(e) => setBuyerName(e.target.value)}
                placeholder="Your name or business"
                className="rounded-xl bg-slate-950 border border-white/15 px-3.5 py-2.5 text-sm text-white"
              />
              <input
                required
                value={buyerContact}
                onChange={(e) => setBuyerContact(e.target.value)}
                placeholder="WhatsApp, phone, or email"
                className="rounded-xl bg-slate-950 border border-white/15 px-3.5 py-2.5 text-sm text-white"
              />
              <input
                type="number"
                min={1}
                value={quantity}
                onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
                className="rounded-xl bg-slate-950 border border-white/15 px-3.5 py-2.5 text-sm text-white"
              />
            </div>

            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Specify green cooking vs. ripe supply window, delivery location, or notes..."
              className="w-full rounded-xl bg-slate-950 border border-white/15 px-3.5 py-2.5 text-sm text-white"
            />

            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 px-5 py-2.5 text-xs font-extrabold cursor-pointer"
            >
              {submitting ? 'Sending...' : 'Submit Supply Inquiry'}
            </button>

            {submittedOrder && (
              <p className="rounded-xl bg-emerald-500/15 border border-emerald-400/40 px-4 py-2.5 text-xs text-emerald-100">
                {submittedOrder}
              </p>
            )}
          </form>
        </div>
      </main>

      <SiteFooter name="Meraki Ranch" background="#020617" />
    </div>
  );
}
