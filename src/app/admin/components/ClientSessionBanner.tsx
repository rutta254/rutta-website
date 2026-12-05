'use client';

import Link from 'next/link';

type ClientSessionBannerProps = {
  href?: string;
};

export default function ClientSessionBanner({ href = '/hub' }: ClientSessionBannerProps) {
  return (
    <div className="flex items-center justify-center py-4">
      <Link
        href={href}
        className="px-6 py-3 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-sm font-extrabold transition"
      >
        Open Client View &rarr;
      </Link>
    </div>
  );
}