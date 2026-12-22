'use client';

import Link from 'next/link';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';

type VenetiaToggle = {
  id: string;
  label: string;
  badge: string;
  href: string;
};

const VENESIA_COLORS = ['#020617', '#1e1b4b', '#312e81'];

const TOGGLES: VenetiaToggle[] = [
  { id: 'apps', label: 'Premium Apps', badge: 'Toggle 1', href: '/mr-universe/venetia/apps' },
  { id: 'accounts', label: 'Premium Accounts', badge: 'Toggle 2', href: '/mr-universe/venetia/apps?category=accounts' },
  { id: 'documents', label: 'Documents', badge: 'Toggle 3', href: '/mr-universe/venetia/apps?category=documents' },
  { id: 'writing', label: 'Writing Tools', badge: 'Toggle 4', href: '/mr-universe/venetia/apps?category=writing' },
  { id: 'forex', label: 'Forex', badge: 'Toggle 5', href: '/mr-universe/venetia/apps?category=forex' },
  { id: 'cloud', label: 'Cloud', badge: 'Toggle 6', href: '/mr-universe/venetia/apps?category=cloud' },
];

export default function VenesiaCloudPage() {
  return (
    <div
      className="min-h-screen flex flex-col text-slate-100 overflow-x-hidden"
      style={{ backgroundColor: VENESIA_COLORS[0] }}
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
          background: `linear-gradient(to bottom, ${VENESIA_COLORS[0]}, ${VENESIA_COLORS[1]}, ${VENESIA_COLORS[2]})`,
        }}
      >
        <div className="w-full max-w-4xl mx-auto flex flex-col items-center text-center space-y-10 page-in">
          <div className="space-y-2">
            <h1 className="text-4xl sm:text-6xl font-black tracking-tight text-white">
              Venesia <span className="text-amber-400">Cloud</span>
            </h1>
            <p className="text-sm sm:text-base text-white/75 max-w-lg mx-auto">
              Select a toggle to open its dedicated page.
            </p>
          </div>

          <section className="w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {TOGGLES.map((t) => (
              <Link
                key={t.id}
                href={t.href}
                className="rounded-2xl border border-white/15 bg-black/30 hover:border-amber-400 hover:bg-amber-400/15 p-6 flex flex-col items-center text-center gap-2 transition"
              >
                <span className="text-[10px] font-extrabold uppercase tracking-widest text-amber-300">
                  {t.badge}
                </span>
                <span className="text-lg font-black text-white">{t.label}</span>
                <span className="text-xs font-bold text-amber-300">Open Page &rarr;</span>
              </Link>
            ))}
          </section>
        </div>
      </main>

      <SiteFooter name="Venesia Cloud" background={VENESIA_COLORS[2]} />
    </div>
  );
}