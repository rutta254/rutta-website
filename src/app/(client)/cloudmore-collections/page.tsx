'use client';

import CloudMoreHeader from './CloudMoreHeader';
import OfferingsGrid from './OfferingsGrid';
import ShowcaseGallery from './ShowcaseGallery';
import CloudMoreStore from './CloudMoreStore';
import { GalleryItem, INSTAGRAM_HANDLE } from './cloudmoreData';
import SiteFooter from '@/components/SiteFooter';
import { Slide } from '@/components/Slide';

// Page colours, top to bottom (deep navy fading into violet).
const CM_COLORS = ['#020617', '#150a2b', '#26104d', '#33105f'];

export default function CloudMoreCollectionsPage() {
  const handleSelectForInquiry = (_item: GalleryItem) => {
    document.getElementById('store')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div
      className="min-h-screen text-slate-50 overflow-x-hidden"
      style={{ backgroundColor: CM_COLORS[0] }}
    >
      <CloudMoreHeader />

      <main>
        {/* Hero */}
        <Slide compact from={CM_COLORS[0]} to={CM_COLORS[1]}>
          <div className="text-center space-y-3 max-w-3xl mx-auto">
            <h1 className="text-4xl sm:text-6xl font-black tracking-tight text-white leading-[1.08]">
              Apparel &amp;{' '}
              <span className="bg-gradient-to-r from-purple-400 via-fuchsia-400 to-cyan-300 bg-clip-text text-transparent">
                Consignments
              </span>
            </h1>
            <p className="text-white/80 text-sm sm:text-base leading-relaxed">
              Explore CloudMore — where fresh clothing and consignment pieces come together.
              Learn who we are, what we deal with, and visit our Instagram &amp; TikTok.
            </p>
          </div>
        </Slide>

        {/* About & What We Deal With */}
        <Slide compact from={CM_COLORS[1]} to={CM_COLORS[2]}>
          <OfferingsGrid />
        </Slide>

        {/* 9:16 Gallery */}
        <Slide compact from={CM_COLORS[2]} to={CM_COLORS[3]}>
          <ShowcaseGallery onSelectForInquiry={handleSelectForInquiry} />
        </Slide>

        {/* Online store */}
        <Slide compact from={CM_COLORS[3]} to={CM_COLORS[0]}>
          <CloudMoreStore />
        </Slide>
      </main>

      <SiteFooter name={`CloudMore (@${INSTAGRAM_HANDLE})`} background={CM_COLORS[0]} />
    </div>
  );
}