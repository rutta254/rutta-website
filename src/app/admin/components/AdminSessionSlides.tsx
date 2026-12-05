'use client';

import Link from 'next/link';
import { ADMIN_SLIDES } from '../types';

export default function AdminSessionSlides() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
      {ADMIN_SLIDES.map((slide) => (
        <Link
          key={slide.id}
          href={slide.href}
          className={`rounded-xl bg-slate-950 border ${slide.accentCard} p-4 flex items-center justify-between gap-3 transition`}
        >
          <span className={`text-sm sm:text-base font-extrabold ${slide.accentText}`}>
            {slide.title}
          </span>
          <span className={`px-3 py-1 rounded-lg text-xs font-bold transition shrink-0 ${slide.accentBtn}`}>
            Open &rarr;
          </span>
        </Link>
      ))}
    </div>
  );
}