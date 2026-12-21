import HayaFeedsHeader from './HayaFeedsHeader';
import HayaFeedsStore from './HayaFeedsStore';

export const dynamic = 'force-dynamic';

export default function HayaFeedsPage() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-50 flex flex-col justify-between overflow-x-hidden">
      <HayaFeedsHeader />

      <main className="max-w-6xl mx-auto w-full px-6 py-4 space-y-5">
        <section className="text-center space-y-1">
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-white leading-[1.08]">
            Quality{' '}
            <span className="bg-gradient-to-r from-emerald-400 via-lime-300 to-amber-300 bg-clip-text text-transparent">
              Animal Feeds
            </span>
          </h1>
          <p className="text-slate-300 text-xs sm:text-sm max-w-3xl mx-auto leading-snug">
            Browse our feeds by animal, pick the number of bags and send an order
            request. We confirm delivery and payment with you directly.
          </p>
        </section>

        <HayaFeedsStore />
      </main>

      <footer className="border-t border-slate-900 py-4 px-6 text-center text-xs text-slate-500">
        &copy; {new Date().getFullYear()} Haya Feeds &bull; Part of RUTTA.COM.
      </footer>
    </div>
  );
}