'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { FaArrowLeft } from 'react-icons/fa6';
import MerakiAboutSection from './MerakiAboutSection';
import MerakiOfferingsSection from './MerakiOfferingsSection';
import MerakiInvestorsSection from './MerakiInvestorsSection';

export default function MerakiRanchPage() {
  const [scrollY, setScrollY] = useState(0);
  const [activeSection, setActiveSection] = useState<'about' | 'offerings' | 'investors'>(
    'about'
  );

  useEffect(() => {
    const onScroll = () => setScrollY(window.scrollY || 0);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Subtle rotation/motion tied to scroll position for Sections 2 & 3
  const sec2RotateDeg = Math.max(-2.5, Math.min(0, -2.5 + scrollY / 180));
  const sec3RotateDeg = Math.max(0, Math.min(2.5, 2.5 - Math.max(0, scrollY - 450) / 220));

  const jumpToSection = (id: 'about' | 'offerings' | 'investors') => {
    setActiveSection(id);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 px-4 py-7 sm:px-8">
      <div className="max-w-6xl mx-auto space-y-10">
        {/* Top Bar & 3-Section Switcher */}
        <header className="sticky top-3 z-30 rounded-2xl bg-slate-900/90 backdrop-blur border border-slate-800 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/hub"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-xs font-bold text-slate-200 transition"
            >
              <FaArrowLeft /> Hub
            </Link>
            <span className="text-xs font-extrabold text-emerald-400">
              Meraki Ranch
            </span>
          </div>

          <nav className="flex flex-wrap items-center gap-1.5 text-xs">
            {(
              [
                { id: 'about', label: '1. About' },
                { id: 'offerings', label: '2. What We Deal With' },
                { id: 'investors', label: '3. Calling for Investors' },
              ] as const
            ).map((nav) => (
              <button
                key={nav.id}
                type="button"
                onClick={() => jumpToSection(nav.id)}
                className={`px-3 py-1.5 rounded-xl font-bold border transition cursor-pointer ${
                  activeSection === nav.id
                    ? 'bg-emerald-400 text-slate-950 border-emerald-300'
                    : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700'
                }`}
              >
                {nav.label}
              </button>
            ))}
          </nav>
        </header>

        {/* Section 1: About Meraki Ranch (Background Image with Low Opacity) */}
        <div className="transition-transform duration-500 ease-out">
          <MerakiAboutSection />
        </div>

        {/* Section 2: What We Deal With (Scroll-Animated Display) */}
        <div
          style={{
            transform: `perspective(1200px) rotateX(${sec2RotateDeg.toFixed(2)}deg)`,
          }}
          className="transition-transform duration-300 ease-out"
        >
          <MerakiOfferingsSection />
        </div>

        {/* Section 3: Calling for Investors (Scroll-Animated Display) */}
        <div
          style={{
            transform: `perspective(1200px) rotateX(${(-sec3RotateDeg).toFixed(2)}deg)`,
          }}
          className="transition-transform duration-300 ease-out"
        >
          <MerakiInvestorsSection />
        </div>
      </div>
    </div>
  );
}