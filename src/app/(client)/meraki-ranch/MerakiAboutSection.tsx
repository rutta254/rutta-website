'use client';

import { FaLeaf, FaMapLocationDot } from 'react-icons/fa6';
import { MERAKI_ABOUT_DATA } from './merakiRanchData';

export default function MerakiAboutSection() {
  return (
    <section
      id="about"
      className="relative overflow-hidden rounded-3xl bg-slate-900 border border-slate-800 p-7 sm:p-11 shadow-2xl"
    >
      {/* Low-opacity background image behind text */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <img
          src={MERAKI_ABOUT_DATA.backgroundImageUrl}
          alt=""
          className={`h-full w-full object-cover ${MERAKI_ABOUT_DATA.backgroundOpacityClass} scale-105`}
        />
        <div className="absolute inset-0 bg-gradient-to-br from-slate-950/85 via-slate-950/75 to-emerald-950/70" />
      </div>

      {/* Foreground text */}
      <div className="relative z-10 max-w-4xl space-y-5">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[11px] font-extrabold uppercase tracking-wider inline-flex items-center gap-1.5">
            <FaLeaf /> {MERAKI_ABOUT_DATA.badge}
          </span>
          <span className="px-3 py-1 rounded-full bg-slate-950/80 border border-slate-700 text-slate-300 text-[11px] font-bold inline-flex items-center gap-1.5">
            <FaMapLocationDot className="text-emerald-400" /> Kagera Province, Northern Tanzania
          </span>
        </div>

        <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
          {MERAKI_ABOUT_DATA.title}
        </h1>

        <p className="text-sm sm:text-base font-bold text-emerald-300">
          {MERAKI_ABOUT_DATA.tagline}
        </p>

        <div className="space-y-4 pt-1">
          {MERAKI_ABOUT_DATA.storyParagraphs.map((paragraph) => (
            <p
              key={paragraph.slice(0, 28)}
              className="text-sm sm:text-[15px] text-slate-200 leading-relaxed"
            >
              {paragraph}
            </p>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 text-xs">
          <div className="rounded-2xl bg-slate-950/75 border border-slate-800/90 p-3.5">
            <div className="text-emerald-400 font-extrabold">What We Have Now</div>
            <div className="text-slate-200 mt-1">
              Land in Kagera with bananas already planted
            </div>
          </div>
          <div className="rounded-2xl bg-slate-950/75 border border-slate-800/90 p-3.5">
            <div className="text-amber-300 font-extrabold">Not Yet Started</div>
            <div className="text-slate-200 mt-1">
              No animals or outside funding in place yet
            </div>
          </div>
          <div className="rounded-2xl bg-slate-950/75 border border-slate-800/90 p-3.5">
            <div className="text-cyan-300 font-extrabold">Model</div>
            <div className="text-slate-200 mt-1">
              ESG circular ranch, animal feed &amp; produce trade
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}