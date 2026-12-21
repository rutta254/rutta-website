import Link from 'next/link';
import { FaArrowLeft } from 'react-icons/fa6';

const NAV = [
  { href: '#about', label: 'About' },
  { href: '#what-we-do', label: 'What we do' },
  { href: '#production', label: 'Production' },
  { href: '#sdg', label: 'SDGs' },
  { href: '#invest', label: 'Invest' },
];

export default function HayaFeedsHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-900 bg-slate-950/85 backdrop-blur-md">
      <div className="max-w-6xl mx-auto px-6 py-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <Link
          href="/hub"
          className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400 hover:text-emerald-400 transition"
        >
          <FaArrowLeft /> Back to Hub
        </Link>

        <div className="flex items-center gap-2">
          <span className="w-7 h-7 rounded-lg bg-emerald-600/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 font-black text-xs">
            HF
          </span>
          <span className="text-base font-extrabold tracking-wide text-white">
            Haya <span className="text-emerald-400">Feeds</span>
          </span>
        </div>

        <nav className="flex items-center gap-4 overflow-x-auto text-xs font-semibold text-slate-400">
          {NAV.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="whitespace-nowrap hover:text-white transition"
            >
              {item.label}
            </a>
          ))}
          <a
            href="#feeds"
            className="whitespace-nowrap px-3 py-1 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold transition"
          >
            Shop feeds
          </a>
        </nav>
      </div>
    </header>
  );
}