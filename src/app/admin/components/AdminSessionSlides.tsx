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
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {ADMIN_SLIDES.map((slide) => {
        const isSelected = selectedSection === slide.id;
        const targetHref = slide.adminHref ?? slide.href;

        return (
          <div
            key={slide.id}
            className={`rounded-2xl bg-slate-950 border ${slide.accentCard} ${
              isSelected ? 'ring-1 ring-white/30' : ''
            } p-5 flex items-center justify-between gap-4 transition`}
          >
            <div className="space-y-2.5 min-w-0">
              <h3 className={`text-lg font-extrabold truncate ${slide.accentText}`}>
                {slide.title}
              </h3>
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href={targetHref}
                  className={`inline-block px-3.5 py-1.5 rounded-xl text-xs font-bold transition ${slide.accentBtn}`}
                >
                  Open {slide.title} &rarr;
                </Link>
                {slide.adminHref && slide.href !== slide.adminHref && (
                  <Link
                    href={slide.href}
                    className="inline-block px-2.5 py-1.5 rounded-xl text-xs font-semibold text-slate-300 bg-slate-900 border border-slate-800 hover:border-slate-700 transition"
                  >
                    Client
                  </Link>
                )}
              </div>
            </div>

            {onSelectSection && (
              <button
                type="button"
                role="switch"
                aria-checked={isSelected}
                aria-label={`Toggle ${slide.title}`}
                onClick={() => onSelectSection(isSelected ? null : slide.id)}
                className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition cursor-pointer ${
                  isSelected
                    ? 'bg-emerald-400 border-emerald-300'
                    : 'bg-slate-800 border-slate-700'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-slate-950 transition ${
                    isSelected ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
