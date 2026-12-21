import Link from 'next/link';
import FeedsAdminPanel from '../components/FeedsAdminPanel';

export const dynamic = 'force-dynamic';

export default function AdminFeedsPage() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 px-4 py-6 sm:px-8">
      <div className="max-w-6xl mx-auto space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-semibold">
          <Link
            href="/admin"
            className="text-slate-400 hover:text-lime-300 transition"
          >
            &larr; Back to Admin
          </Link>
          <Link
            href="/haya-feeds"
            className="text-slate-400 hover:text-lime-300 transition"
          >
            View client page &rarr;
          </Link>
        </div>

        <div className="text-center space-y-1">
          <div className="text-xs font-bold uppercase tracking-widest text-lime-300">
            Admin
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
            Haya Feeds Management
          </h1>
        </div>

        <section className="rounded-2xl bg-slate-900/90 border border-slate-800 p-5 sm:p-6">
          <FeedsAdminPanel />
        </section>
      </div>
    </div>
  );
}