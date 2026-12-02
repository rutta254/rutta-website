'use client';

import CloudMoreHeader from './CloudMoreHeader';
import OfferingsGrid from './OfferingsGrid';
import ShowcaseGallery from './ShowcaseGallery';
import SocialMediaGallery from './SocialMediaGallery';
import CloudMoreStore from './CloudMoreStore';
import { GalleryItem, INSTAGRAM_HANDLE } from './cloudmoreData';

export default function CloudMoreCollectionsPage() {
  const handleSelectForInquiry = (_item: GalleryItem) => {
    document.getElementById('store')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50 flex flex-col justify-between overflow-x-hidden">
      <CloudMoreHeader />

      <main className="max-w-6xl mx-auto w-full px-6 py-6 sm:py-8 space-y-10">
        {/* Hero */}
        <section className="space-y-2">
          <h1 className="text-4xl sm:text-5xl font-black tracking-tight text-white leading-[1.08]">
            Apparel &amp;{' '}
            <span className="bg-gradient-to-r from-purple-400 via-fuchsia-400 to-cyan-300 bg-clip-text text-transparent">
              Consignments
            </span>
          </h1>
          <p className="text-slate-300 text-xs sm:text-sm md:whitespace-nowrap leading-relaxed">
            Explore CloudMore — where fresh clothing and consignment pieces come together. Learn who we are, what we deal with, and visit our Instagram &amp; TikTok.
          </p>
        </section>

        {/* About & What We Deal With */}
        <OfferingsGrid />

        {/* 9:16 Gallery */}
        <ShowcaseGallery onSelectForInquiry={handleSelectForInquiry} />

        {/* Social Media Gallery (TikTok & Instagram) */}
        <SocialMediaGallery />

        {/* Alibaba-Style Online Store */}
        <CloudMoreStore />
      </main>

      <footer className="border-t border-slate-900 py-5 px-6 text-center text-xs text-slate-500">
        &copy; {new Date().getFullYear()} CloudMore (@{INSTAGRAM_HANDLE}) &bull; Part of RUTTA.COM.
      </footer>
    </div>
  );
}