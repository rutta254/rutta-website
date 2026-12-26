import AdminViewBanner from '@/components/AdminViewBanner';
import SiteFooter from '@/components/SiteFooter';
import { getIsAdmin } from '@/lib/isAdmin';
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
  const { isAdmin } = await getIsAdmin();

  return (
    <div
      className="min-h-screen text-slate-50 overflow-x-clip"
      style={{ backgroundColor: SLIDE_COLORS[0] }}
    >
      <HayaFeedsHeader />

      {isAdmin && <AdminViewBanner href="/admin/feeds" label="Manage feeds and orders" />}

      <main>
        {/* Slide 1: welcome */}
        <Slide compact from={SLIDE_COLORS[0]} to={SLIDE_COLORS[1]}>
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
        <Slide compact from={SLIDE_COLORS[6]} to={SLIDE_COLORS[7]}>
          <HayaFeedsStore />
        </Slide>
      </main>

      <SiteFooter name="Haya Feeds" background={SLIDE_COLORS[7]} />
    </div>
  );
}