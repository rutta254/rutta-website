'use client';

import { signOut } from 'next-auth/react';

type AdminFooterBarProps = {
  formattedTimer: string;
};

export default function AdminFooterBar({ formattedTimer }: AdminFooterBarProps) {
  return (
    <footer className="max-w-6xl mx-auto w-full pt-3 border-t border-slate-800/80 flex items-center justify-between gap-4 text-xs">
      <div className="px-3.5 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-cyan-300 font-mono font-semibold">
        {formattedTimer}
      </div>

      <button
        type="button"
        onClick={() => signOut({ callbackUrl: '/login' })}
        className="px-4 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-300 font-bold transition cursor-pointer"
      >
        Sign Out
      </button>
    </footer>
  );
}