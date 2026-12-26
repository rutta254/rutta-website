import Link from 'next/link';

export default function CloudMoMovieManager() {
  return (
    <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-3">
      <h2 className="text-xl font-black text-white">CloudMo movies</h2>
      <p className="text-xs text-slate-400">Add, edit and reorder movies in one place.</p>
      <Link
        href="/admin/cloudmo"
        className="inline-block px-4 py-2 rounded-xl bg-amber-400 text-slate-950 text-xs font-extrabold"
      >
        Manage movies &rarr;
      </Link>
    </div>
  );
}