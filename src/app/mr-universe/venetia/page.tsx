'use client';

import Link from 'next/link';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import { CATEGORY_LABELS, VENETIA_CATEGORIES } from '@/lib/venetiaCatalog';

const VENETIA_COLORS = ['#020617', '#1e1b4b', '#312e81'];

export default function VenesiaCloudPage() {
  return (
    <div
      className="min-h-screen flex flex-col text-slate-100 overflow-x-hidden"
      style={{ backgroundColor: VENETIA_COLORS[0] }}
    >
      <SiteHeader
        initials="VC"
        nameFirst="Venesia"
        nameSecond="Cloud"
        accent="amber"
        backHref="/mr-universe"
        backLabel="Mr. Universe"
      />

      <main
        className="flex-1 flex flex-col items-center justify-center px-4 sm:px-8 py-12"
        style={{
          background: `linear-gradient(to bottom, ${VENETIA_COLORS[0]}, ${VENETIA_COLORS[1]}, ${VENETIA_COLORS[2]})`,
        }}
      >
        <div className="w-full max-w-4xl mx-auto flex flex-col items-center text-center space-y-10 page-in">
          <div className="space-y-2">
            <h1 className="text-4xl sm:text-6xl font-black tracking-tight text-white">
              Venesia <span className="text-amber-400">Cloud</span>
            </h1>
            <p className="text-sm sm:text-base text-white/75 max-w-lg mx-auto">
              Select one of the six toggles to open its dedicated catalog page.
            </p>
          </div>

          <section className="w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {VENETIA_CATEGORIES.map((category) => {
              const meta = CATEGORY_LABELS[category];
              return (
                <Link
                  key={category}
                  href={`/mr-universe/venetia/${category}`}
                  className="rounded-2xl border border-white/15 bg-black/30 hover:border-amber-400 hover:bg-amber-400/15 p-6 flex flex-col items-center text-center gap-2 transition"
                >
                  <span className="text-[10px] font-extrabold uppercase tracking-widest text-amber-300">
                    {meta.badge}
                  </span>
                  <span className="text-lg font-black text-white">{meta.title}</span>
                  <span className="text-xs font-bold text-amber-300">Open {meta.title} &rarr;</span>
                </Link>
              );
            })}
          </section>
        </div>
      </main>

      <SiteFooter name="Venesia Cloud" background={VENETIA_COLORS[2]} />
    </div>
  );
}