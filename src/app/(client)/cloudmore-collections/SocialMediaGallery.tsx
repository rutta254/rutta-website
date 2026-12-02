'use client';

import { FaArrowUpRightFromSquare, FaInstagram, FaShareNodes, FaTiktok } from 'react-icons/fa6';
import {
  INSTAGRAM_HANDLE,
  INSTAGRAM_URL,
  TIKTOK_HANDLE,
  TIKTOK_URL,
} from './cloudmoreData';

const SOCIAL_CARDS = [
  {
    id: 'social-tiktok',
    platform: 'TikTok',
    handle: `@${TIKTOK_HANDLE}`,
    url: TIKTOK_URL,
    badge: 'Short-Form & Fit Checks',
    description: 'Watch 9:16 drops, styling clips, and fresh arrivals on TikTok.',
    accentText: 'text-cyan-400',
    hoverBorder: 'hover:border-cyan-500/50',
    iconBg: 'bg-cyan-500/10 border-cyan-500/30 text-cyan-400',
    Icon: FaTiktok,
  },
  {
    id: 'social-instagram',
    platform: 'Instagram',
    handle: `@${INSTAGRAM_HANDLE}`,
    url: INSTAGRAM_URL,
    badge: 'Lookbook & Consignments',
    description: 'Browse photo sets, consignment highlights, and direct updates on Instagram.',
    accentText: 'text-pink-400',
    hoverBorder: 'hover:border-pink-500/50',
    iconBg: 'bg-pink-500/10 border-pink-500/30 text-pink-400',
    Icon: FaInstagram,
  },
];

export default function SocialMediaGallery() {
  return (
    <section id="socials" className="scroll-mt-28 space-y-4">
      <div className="border-b border-slate-900 pb-3">
        <span className="text-xs font-bold uppercase tracking-widest text-purple-400 flex items-center gap-2">
          <FaShareNodes /> Social Media Gallery
        </span>
        <h2 className="text-2xl font-extrabold text-white mt-1">
          Official Social Accounts
        </h2>
        <p className="text-xs sm:text-sm text-slate-400 mt-1">
          Click either social card below to open CloudMore Collections directly.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {SOCIAL_CARDS.map((card) => {
          const IconComponent = card.Icon;
          return (
            <a
              key={card.id}
              href={card.url}
              target="_blank"
              rel="noopener noreferrer"
              className={`group rounded-2xl bg-slate-900/80 border border-slate-800 ${card.hoverBorder} p-5 flex items-start justify-between gap-4 transition shadow-lg`}
            >
              <div className="space-y-2">
                <div className="flex items-center gap-3">
                  <span
                    className={`w-10 h-10 rounded-xl border flex items-center justify-center text-lg ${card.iconBg}`}
                  >
                    <IconComponent />
                  </span>
                  <div>
                    <h3 className={`text-base font-bold ${card.accentText}`}>
                      {card.platform}
                    </h3>
                    <p className="text-xs text-slate-400">{card.handle}</p>
                  </div>
                </div>
                <span className="inline-block text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-950 border border-slate-800 text-slate-300">
                  {card.badge}
                </span>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {card.description}
                </p>
              </div>

              <FaArrowUpRightFromSquare className="text-xs text-slate-400 group-hover:text-white shrink-0 mt-1 transition" />
            </a>
          );
        })}
      </div>
    </section>
  );
}