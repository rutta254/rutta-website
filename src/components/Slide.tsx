// Shared building blocks for the full-width, colour-fading sections used across the site.

export function Slide({
  id,
  from,
  to,
  compact = false,
  children,
}: {
  id?: string;
  from: string;
  to: string;
  compact?: boolean; // true = not forced to full screen height (good for forms and short sections)
  children: React.ReactNode;
}) {
  return (
    <section
      id={id}
      className={`scroll-mt-16 flex items-center justify-center px-6 ${
        compact ? 'py-12' : 'min-h-screen py-20'
      }`}
      style={{ background: `linear-gradient(to bottom, ${from}, ${to})` }}
    >
      <div className="w-full max-w-6xl mx-auto">{children}</div>
    </section>
  );
}

export function SlideHeading({
  icon,
  label,
  title,
  intro,
  accent,
}: {
  icon?: React.ReactNode;
  label: string;
  title: string;
  intro?: string;
  accent: string;
}) {
  return (
    <div className="text-center space-y-4 mb-12 max-w-3xl mx-auto">
      <span
        className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-white/15 bg-black/20 text-xs font-bold uppercase tracking-widest ${accent}`}
      >
        {icon} {label}
      </span>
      <h2 className="text-3xl sm:text-5xl font-black tracking-tight text-white">
        {title}
      </h2>
      {intro && (
        <p className="text-sm sm:text-base text-white/75 leading-relaxed">{intro}</p>
      )}
    </div>
  );
}

export const card =
  'rounded-2xl bg-black/25 border border-white/10 backdrop-blur-sm p-6 text-center';