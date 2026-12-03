'use client';

import { signOut } from 'next-auth/react';

type AdminFooterBarProps = {
  formattedTimer: string;
};

export default function AdminFooterBar({ formattedTimer }: AdminFooterBarProps) {
  return (
    <footer className="max-w-6xl mx-auto w-full mt-8 pt-4 border-t border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
      <div className="px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-800 text-cyan-300 font-mono font-semibold">
        Session Timer: {formattedTimer}
      </div>

      <button
        type="button"
        onClick={() => signOut({ callbackUrl: '/login' })}
        className="px-5 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-300 font-bold transition cursor-pointer"
      >
        Sign Out
      </button>

      <div className="px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-800 text-cyan-300 font-mono font-semibold">
        Session Timer: {formattedTimer}
      </div>
    </footer>
  );
}