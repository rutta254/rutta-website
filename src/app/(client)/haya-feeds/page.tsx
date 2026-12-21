import Link from 'next/link';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import HayaFeedsHeader from './HayaFeedsHeader';
import HayaFeedsStore from './HayaFeedsStore';
import {
  AboutSection,
  InvestmentSection,
  ProductionSection,
  SLIDE_COLORS,
  SdgSection,
  Slide,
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
    <div
      className="min-h-screen text-slate-50 overflow-x-hidden"
      style={{ backgroundColor: SLIDE_COLORS[0] }}
    >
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

      <main>
        {/* Slide 1: welcome */}
        <Slide from={SLIDE_COLORS[0]} to={SLIDE_COLORS[1]}>
          <div className="text-center space-y-6 max-w-3xl mx-auto">
            <h1 className="text-4xl sm:text-6xl font-black tracking-tight text-white leading-[1.08]">
              Quality{' '}
              <span className="bg-gradient-to-r from-emerald-400 via-lime-300 to-amber-300 bg-clip-text text-transparent">
                Animal Feeds
              </span>
            </h1>
            <p className="text-white/80 text-base sm:text-lg leading-relaxed">
              Nutrition for dairy, beef, poultry, pigs, goats, sheep and fish,
              from the Haya Group.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <a
                href="#feeds"
                className="px-6 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-sm font-extrabold transition"
              >
                Shop feeds
              </a>
              <a
                href="#invest"
                className="px-6 py-3 rounded-xl bg-white/5 hover:bg-white/10 text-white border border-white/15 text-sm font-semibold transition"
              >
                Invest with us
              </a>
            </div>
          </div>
        </Slide>

        <AboutSection />
        <WhatWeDoSection />
        <ProductionSection />
        <SdgSection />
        <InvestmentSection />

        {/* Last slide: the shop, ending in amber */}
        <Slide from={SLIDE_COLORS[6]} to={SLIDE_COLORS[7]}>
          <HayaFeedsStore />
        </Slide>
      </main>

      <footer
        className="border-t border-white/10 py-4 px-6 text-center text-xs text-white/50"
        style={{ backgroundColor: SLIDE_COLORS[7] }}
      >
        &copy; {new Date().getFullYear()} Haya Feeds &bull; Part of RUTTA.COM.
      </footer>
    </div>
  );
}