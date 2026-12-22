import Link from 'next/link';
import { notFound } from 'next/navigation';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import { VENETIA_APPS } from '@/lib/venetiaApps';

const VENETIA_COLORS = ['#020617', '#1e1b4b', '#312e81'];

export default async function VenetiaAppDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const app = VENETIA_APPS.find((item) => item.slug === slug);

  if (!app) {
    notFound();
  }

  return (
    <div
      className="min-h-screen flex flex-col text-slate-100 overflow-x-hidden"
      style={{ backgroundColor: VENETIA_COLORS[0] }}
    >
      <SiteHeader
        initials="VA"
        nameFirst="Venesia"
        nameSecond="Apps"
        accent="amber"
        backHref="/mr-universe/venetia/apps"
        backLabel="All Apps"
      />

      <main
        className="flex-1 px-4 sm:px-8 py-10"
        style={{
          background: `linear-gradient(to bottom, ${VENETIA_COLORS[0]}, ${VENETIA_COLORS[1]}, ${VENETIA_COLORS[2]})`,
        }}
      >
        <div className="max-w-3xl mx-auto space-y-6 page-in">
          <section className="rounded-2xl bg-black/35 border border-white/15 p-6 sm:p-8 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <span className="text-5xl" aria-hidden="true">
                  {app.logo}
                </span>
                <div>
                  <h1 className="text-2xl sm:text-4xl font-black text-white">{app.name}</h1>
                  <p className="text-xs text-white/65">{app.billing}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-2xl font-black text-amber-400">
                  KES {app.priceKes.toLocaleString()}
                </p>
                <p className="text-[11px] text-white/60">Checkout integration next</p>
              </div>
            </div>

            <p className="text-sm text-white/85 leading-relaxed">{app.description}</p>

            <div className="space-y-2">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
                Supported Platforms
              </h2>
              <div className="flex flex-wrap gap-2">
                {app.platforms.map((platform) => (
                  <span
                    key={platform}
                    className="px-3 py-1 rounded-full text-xs font-bold bg-slate-950/70 border border-white/15 text-slate-100"
                  >
                    {platform}
                  </span>
                ))}
              </div>
            </div>

            <div className="space-y-2.5 pt-2 border-t border-white/10">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
                How to Install
              </h2>
              <ol className="list-decimal list-inside space-y-1.5 text-sm text-white/85">
                {app.installSteps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            </div>

            <div className="pt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/10">
              <Link
                href="/mr-universe/venetia/apps"
                className="text-xs font-bold text-white/75 hover:text-white"
              >
                &larr; Back to catalog
              </Link>
              <span className="px-5 py-2.5 rounded-xl bg-amber-400/20 border border-amber-400/50 text-amber-200 text-xs font-extrabold">
                Payment Checkout Queue (Pending Integration)
              </span>
            </div>
          </section>
        </div>
      </main>

      <SiteFooter name="Venesia Apps" background={VENETIA_COLORS[2]} />
    </div>
  );
}