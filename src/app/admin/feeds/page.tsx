import Link from 'next/link';
import FeedsAdminPanel from '../components/FeedsAdminPanel';
import FeedsChatAdmin from '../components/FeedsChatAdmin';

export const dynamic = 'force-dynamic';

export default function AdminFeedsPage() {
  return (
    <div className="min-h-screen bg-slate-950 px-4 py-6 text-slate-100 sm:px-8">
      <div className="mx-auto max-w-6xl space-y-5">
        <div className="flex justify-between text-xs font-semibold text-slate-400">
          <Link href="/admin">&larr; Back to Admin</Link>
          <Link href="/haya-feeds">View client page &rarr;</Link>
        </div>
        <h1 className="text-center text-2xl font-black text-white">Haya Feeds Management</h1>
        <section className="rounded-2xl border border-slate-800 bg-slate-900/90 p-5">
          <FeedsAdminPanel />
        </section>
        <section className="rounded-2xl border border-slate-800 bg-slate-900/90 p-5">
          <FeedsChatAdmin />
        </section>
      </div>
    </div>
  );
}