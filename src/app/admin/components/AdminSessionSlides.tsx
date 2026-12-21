'use client';

import Link from 'next/link';
import { ADMIN_SLIDES, type AdminSectionId } from '../types';

export type AdminSessionSlidesProps = {
  selectedSection?: AdminSectionId | null;
  onSelectSection?: (id: AdminSectionId | null) => void;
};

export default function AdminSessionSlides({
  selectedSection = null,
  onSelectSection,
}: AdminSessionSlidesProps) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-300">
          Admin Session Slides — Click to Open Website Section
        </h2>
        <span className="text-xs text-slate-400">6 Sections</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {ADMIN_SLIDES.map((slide, index) => {
          const isSelected = selectedSection === slide.id;
          return (
            <div
              key={slide.id}
              className={`rounded-2xl bg-slate-950 border ${slide.accentCard} ${
                isSelected ? 'ring-1 ring-white/25' : ''
              } p-5 flex flex-col justify-between gap-4 transition`}
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${slide.accentBadge}`}
                  >
                    Slide 0{index + 1}
                  </span>
                  {onSelectSection && (
                    <button
                      type="button"
                      onClick={() => onSelectSection(isSelected ? null : slide.id)}
                      className={`text-xs font-bold underline cursor-pointer ${slide.accentText}`}
                    >
                      {isSelected ? 'Hide Panel' : 'Inspect Panel'}
                    </button>
                  )}
                </div>

                <h3 className={`text-lg font-extrabold ${slide.accentText}`}>
                  {slide.title}
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  {slide.subtitle}
                </p>
              </div>

              <div className="pt-2 flex items-center justify-between gap-2">
                <Link
                  href={slide.href}
                  className={`inline-block px-3.5 py-1.5 rounded-xl text-xs font-bold transition ${slide.accentBtn}`}
                >
                  Open {slide.title} &rarr;
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}