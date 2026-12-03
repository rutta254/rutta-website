'use client';

import Link from 'next/link';
import { ADMIN_SLIDES } from '../types';

type ClientSessionBannerProps = {
  username: string;
  userId: string;
  clientTargetHref: string;
  onSelectClientTarget: (href: string) => void;
};

export default function ClientSessionBanner({
  username,
  userId,
  clientTargetHref,
  onSelectClientTarget,
}: ClientSessionBannerProps) {
  return (
    <div className="rounded-2xl bg-slate-950 border border-emerald-500/30 p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
            Client Session Active
          </span>
          <h2 className="text-lg font-extrabold text-white">
            View Website as Client ({username} &bull; {userId})
          </h2>
          <p className="text-xs text-slate-400">
            Your admin session stays logged in—open the client side directly without signing in again.
          </p>
        </div>

        <Link
          href={clientTargetHref}
          className="px-5 py-2.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-extrabold text-center transition shrink-0"
        >
          Open Client View &rarr;
        </Link>
      </div>

      <div className="flex flex-wrap gap-2 pt-1">
        {[{ id: 'hub' as const, title: 'Client Hub', href: '/hub' }, ...ADMIN_SLIDES].map(
          (dest) => {
            const active = clientTargetHref === dest.href;
            return (
              <button
                key={dest.id}
                type="button"
                onClick={() => onSelectClientTarget(dest.href)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                  active
                    ? 'bg-emerald-400/20 text-emerald-300 border-emerald-400/50'
                    : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-700'
                }`}
              >
                {dest.title}
              </button>
            );
          }
        )}
      </div>
    </div>
  );
}