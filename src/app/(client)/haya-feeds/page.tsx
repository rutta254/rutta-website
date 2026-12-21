import Link from 'next/link';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import HayaFeedsHeader from './HayaFeedsHeader';
import HayaFeedsStore from './HayaFeedsStore';
import {
  AboutSection,
  InvestmentSection,
  ProductionSection,
  SdgSection,
  WhatWeDoSection,
} from './HayaFeedsSections';

export const dynamic = 'force-dynamic';

export default async function HayaFeedsPage() {
  const session = await getServerSession(authOptions);
  const role = (session?.user as { role?: string } | undefined)?.role;
  const email = session?.user?.email?.trim().toLowerCase();
  const isAdmin = Boolean(
    session && (role === 'ADMIN' || email === 'the_subsaharan@proton.me')
  );

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50 flex flex-col justify-between overflow-x-hidden">
      <HayaFeedsHeader />

      {isAdmin && (
        <div className="bg-lime-400/10 border-b border-lime-400/30">
          <div className="max-w-6xl mx-auto px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-lime-200">
              You are viewing the client page as admin.
            </span>
            <Link
              href="/admin/feeds"
              className="font-bold text-lime-300 hover:text-white transition"
            >
              Manage feeds and orders &rarr;
            </Link>
          </div>
        </div>
      )}

      <main className="max-w-6xl mx-auto w-full px-6 py-8 space-y-14">
        <section className="text-center space-y-4">
          <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-white leading-[1.08]">
            Quality{' '}
            <span className="bg-gradient-to-r from-emerald-400 via-lime-300 to-amber-300 bg-clip-text text-transparent">
              Animal Feeds
            </span>
          </h1>
          <p className="text-slate-300 text-sm sm:text-base max-w-2xl mx-auto leading-relaxed">
            Nutrition for dairy, beef, poultry, pigs, goats, sheep and fish,
            from the Haya Group.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <a
              href="#feeds"
              className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-sm font-extrabold transition"
            >
              Shop feeds
            </a>
            <a
              href="#invest"
              className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-800 text-sm font-semibold transition"
            >
              Invest with us
            </a>
          </div>
        </section>

        <AboutSection />
        <WhatWeDoSection />
        <ProductionSection />
        <SdgSection />
        <InvestmentSection />

        <HayaFeedsStore />
      </main>

      <footer className="border-t border-slate-900 py-4 px-6 text-center text-xs text-slate-500">
        &copy; {new Date().getFullYear()} Haya Feeds &bull; Part of RUTTA.COM.
      </footer>
    </div>
  );
}