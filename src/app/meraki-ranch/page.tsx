'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import MerakiOrders from '@/components/MerakiOrders';
import { CATEGORIES, type MerakiItem } from '@/lib/merakiRanchData';

const PALETTES = [
  'linear-gradient(180deg, #052e16, #064e3b 55%, #020617)',
  'linear-gradient(180deg, #064e3b, #115e59 55%, #0f172a)',
  'linear-gradient(180deg, #451a03, #78350f 55%, #020617)',
];

export default function MerakiRanchPage() {
  const [palette, setPalette] = useState(0);
  const [items, setItems] = useState<MerakiItem[]>([]);
  const [group, setGroup] = useState('All');

  useEffect(() => {
    fetch('/api/meraki/items', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => setItems(d.items ?? []))
      .catch(() => {});
    const onScroll = () => {
      const height = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = height > 0 ? window.scrollY / height : 0;
      setPalette(ratio < 0.34 ? 0 : ratio < 0.72 ? 1 : 2);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const find = (slug: string) => items.find((i) => i.slug === slug);
  const cover = find('ranch-cover')?.imageUrl;
  const shown = CATEGORIES.filter((c) => group === 'All' || c.group === group);

  return (
    <div className="flex min-h-screen flex-col bg-slate-950 text-slate-100">
      <SiteHeader initials="MR" nameFirst="Meraki" nameSecond="Ranch" accent="emerald" />

      <main className="flex-1 space-y-16 px-4 py-10 sm:px-8" style={{ background: PALETTES[palette] }}>
        <section className="relative mx-auto max-w-4xl overflow-hidden rounded-3xl border border-white/15 bg-black/35 p-8 text-center sm:p-12">
          {cover && <img src={cover} alt="" className="absolute inset-0 h-full w-full object-cover opacity-25" />}
          <div className="relative space-y-3">
            <h1 className="text-4xl font-black text-white sm:text-6xl">Meraki <span className="text-emerald-300">Ranch</span></h1>
            <p className="text-sm font-semibold text-emerald-100">Circular ranch and produce enterprise · Kagera, Northern Tanzania</p>
            <p className="text-sm text-white/80">Starting from family banana plots and scaling toward livestock, feeds, solar pumping and biodigesters.</p>
          </div>
        </section>

        <section className="mx-auto max-w-5xl space-y-5 text-center">
          <h2 className="text-3xl font-black text-white sm:text-5xl">What We Deal With</h2>
          <div className="flex flex-wrap justify-center gap-2">
            {['All', 'Crops', 'Livestock', 'Poultry', 'Feeds'].map((g) => (
              <button key={g} type="button" onClick={() => setGroup(g)}
                className={`rounded-full border px-4 py-1.5 text-xs font-bold ${group === g ? 'border-emerald-300 bg-emerald-400 text-slate-950' : 'border-white/15 bg-black/30'}`}>
                {g}
              </button>
            ))}
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {shown.map((c) => {
              const item = find(c.slug);
              return (
                <Link key={c.slug} href={`/meraki-ranch/${c.slug}`} className="overflow-hidden rounded-2xl border border-white/15 bg-black/35 transition hover:-translate-y-1 hover:border-emerald-300">
                  {item?.imageUrl ? (
                    <img src={item.imageUrl} alt={c.title} className="h-36 w-full object-cover" />
                  ) : (
                    <div className="flex h-36 items-center justify-center text-xs text-white/40">Photo coming soon</div>
                  )}
                  <div className="p-4">
                    <p className="text-[10px] font-bold uppercase text-emerald-300">{c.group}</p>
                    <h3 className="text-lg font-black text-white">{c.title}</h3>
                    <p className="line-clamp-2 text-xs text-white/70">{item?.tagline}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        <MerakiOrders />

        <section className="mx-auto max-w-3xl space-y-4 rounded-3xl border border-amber-300/30 bg-black/40 p-8 text-center">
          <h2 className="text-3xl font-black text-white">Invest From Day One</h2>
          <p className="text-sm text-white/80">Land and bananas are already in place. Backing supports avocado expansion, feed machinery, borehole and solar pumping, and phased livestock growth.</p>
          <a href="mailto:the_subsaharan@proton.me?subject=Meraki%20Ranch%20investment" className="inline-block rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-extrabold text-slate-950">
            Email us about investing
          </a>
        </section>
      </main>

      <SiteFooter name="Meraki Ranch" background="#020617" />
    </div>
  );
}