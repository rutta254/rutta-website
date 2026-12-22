import Link from 'next/link';
import { FaArrowLeft } from 'react-icons/fa6';

type Accent = 'emerald' | 'amber' | 'sky' | 'violet' | 'cyan';

// Tailwind needs full class names written out, so each accent is listed here.
const ACCENTS: Record<Accent, { text: string; hover: string; badge: string; cta: string }> = {
  emerald: {
    text: 'text-emerald-400',
    hover: 'hover:text-emerald-400',
    badge: 'bg-emerald-600/15 border-emerald-500/30 text-emerald-400',
    cta: 'bg-emerald-500 hover:bg-emerald-400',
  },
  amber: {
    text: 'text-amber-400',
    hover: 'hover:text-amber-400',
    badge: 'bg-amber-600/15 border-amber-500/30 text-amber-400',
    cta: 'bg-amber-500 hover:bg-amber-400',
  },
  sky: {
    text: 'text-sky-400',
    hover: 'hover:text-sky-400',
    badge: 'bg-sky-600/15 border-sky-500/30 text-sky-400',
    cta: 'bg-sky-500 hover:bg-sky-400',
  },
  violet: {
    text: 'text-violet-400',
    hover: 'hover:text-violet-400',
    badge: 'bg-violet-600/15 border-violet-500/30 text-violet-400',
    cta: 'bg-violet-500 hover:bg-violet-400',
  },
  cyan: {
    text: 'text-cyan-400',
    hover: 'hover:text-cyan-400',
    badge: 'bg-cyan-600/15 border-cyan-500/30 text-cyan-400',
    cta: 'bg-cyan-500 hover:bg-cyan-400',
  },
};

export type NavItem = { href: string; label: string };

type Props = {
  initials: string; // e.g. "HF"
  nameFirst: string; // e.g. "Haya"
  nameSecond: string; // e.g. "Feeds" (shown in the accent colour)
  accent?: Accent;
  nav?: NavItem[];
  cta?: NavItem;
  showBack?: boolean; // false on the home page
  backHref?: string;
  backLabel?: string;
};

export default function SiteHeader({
  initials,
  nameFirst,
  nameSecond,
  accent = 'emerald',
  nav = [],
  cta,
  showBack = true,
  backHref = '/hub',
  backLabel = 'Back to Hub',
}: Props) {
  const a = ACCENTS[accent];

  return (
    <header className="sticky top-0 z-40 border-b border-slate-900 bg-slate-950/85 backdrop-blur-md">
      <div className="max-w-6xl mx-auto px-6 py-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        {showBack ? (
          <Link
            href={backHref}
            className={`inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400 transition ${a.hover}`}
          >
            <FaArrowLeft /> {backLabel}
          </Link>
        ) : (
          <div className="flex items-center gap-2">
            <span
              className={`w-7 h-7 rounded-lg border flex items-center justify-center font-black text-xs ${a.badge}`}
            >
              {initials}
            </span>
            <span className="text-base font-extrabold tracking-wide text-white">
              {nameFirst} <span className={a.text}>{nameSecond}</span>
            </span>
          </div>
        )}

        {showBack && (
          <div className="flex items-center gap-2">
            <span
              className={`w-7 h-7 rounded-lg border flex items-center justify-center font-black text-xs ${a.badge}`}
            >
              {initials}
            </span>
            <span className="text-base font-extrabold tracking-wide text-white">
              {nameFirst} <span className={a.text}>{nameSecond}</span>
            </span>
          </div>
        )}

        <nav className="flex items-center gap-4 overflow-x-auto text-xs font-semibold text-slate-400">
          {nav.map((item) => (
            <a key={item.href} href={item.href} className="whitespace-nowrap hover:text-white transition">
              {item.label}
            </a>
          ))}
          {cta && (
            <a
              href={cta.href}
              className={`whitespace-nowrap px-3 py-1 rounded-full text-slate-950 font-bold transition ${a.cta}`}
            >
              {cta.label}
            </a>
          )}
        </nav>
      </div>
    </header>
  );
}