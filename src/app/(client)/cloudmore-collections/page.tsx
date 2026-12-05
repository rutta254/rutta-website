'use client';

import CloudMoreHeader from './CloudMoreHeader';
import OfferingsGrid from './OfferingsGrid';
import ShowcaseGallery from './ShowcaseGallery';
import CloudMoreStore from './CloudMoreStore';
import { GalleryItem, INSTAGRAM_HANDLE } from './cloudmoreData';

export default function CloudMoreCollectionsPage() {
  const handleSelectForInquiry = (_item: GalleryItem) => {
    document.getElementById('store')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50 flex flex-col justify-between overflow-x-hidden">
      <CloudMoreHeader />

      <main className="max-w-6xl mx-auto w-full px-6 py-4 space-y-5">
        {/* Hero */}
        <section className="text-center space-y-1">
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-white leading-[1.08]">
            Apparel &amp;{' '}
            <span className="bg-gradient-to-r from-purple-400 via-fuchsia-400 to-cyan-300 bg-clip-text text-transparent">
              Consignments
            </span>
          </h1>
          <p className="text-slate-300 text-xs sm:text-sm max-w-3xl mx-auto leading-snug">
            Explore CloudMore — where fresh clothing and consignment pieces come together. Learn who we are, what we deal with, and visit our Instagram &amp; TikTok.
          </p>
        </section>

        {/* About & What We Deal With */}
        <OfferingsGrid />

        {/* 9:16 Gallery */}
        <ShowcaseGallery onSelectForInquiry={handleSelectForInquiry} />

        {/* Alibaba-Style Online Store */}
        <CloudMoreStore />
      </main>

      <footer className="border-t border-slate-900 py-4 px-6 text-center text-xs text-slate-500">
        &copy; {new Date().getFullYear()} CloudMore (@{INSTAGRAM_HANDLE}) &bull; Part of RUTTA.COM.
      </footer>
    </div>
  );
}