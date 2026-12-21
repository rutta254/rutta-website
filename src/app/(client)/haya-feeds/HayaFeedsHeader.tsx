import Link from 'next/link';
import { FaArrowLeft } from 'react-icons/fa6';

export default function HayaFeedsHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-900 bg-slate-950/85 backdrop-blur-md">
      <div className="max-w-6xl mx-auto px-6 py-3 flex flex-wrap items-center justify-between gap-4">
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

        <nav className="flex items-center gap-5 text-xs font-semibold text-slate-400">
          <a href="#feeds" className="text-emerald-300 hover:text-white transition">
            Feeds
          </a>
        </nav>
      </div>
    </header>
  );
}