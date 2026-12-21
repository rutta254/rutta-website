import {
  FaChartLine,
  FaGlobe,
  FaHandshake,
  FaIndustry,
  FaSeedling,
} from 'react-icons/fa6';
import { HAYA_FEEDS_CONTENT } from './hayaFeedsData';

const { about, whatWeDo, production, sdg, investment } = HAYA_FEEDS_CONTENT;

function SectionLabel({
  icon,
  children,
}: {
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <span className="text-xs font-bold uppercase tracking-widest text-emerald-400 flex items-center gap-2">
      {icon} {children}
    </span>
  );
}

export function AboutSection() {
  return (
    <section id="about" className="scroll-mt-20 space-y-3">
      <SectionLabel icon={<FaSeedling />}>About us</SectionLabel>
      <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
        {about.heading}
      </h2>
      <div className="space-y-3 max-w-3xl">
        {about.paragraphs.map((p) => (
          <p key={p.slice(0, 30)} className="text-sm text-slate-300 leading-relaxed">
            {p}
          </p>
        ))}
      </div>
    </section>
  );
}

export function WhatWeDoSection() {
  return (
    <section id="what-we-do" className="scroll-mt-20 space-y-4">
      <SectionLabel icon={<FaSeedling />}>What we do</SectionLabel>
      <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
        {whatWeDo.heading}
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {whatWeDo.items.map((item) => (
          <div
            key={item.title}
            className="rounded-2xl bg-slate-900/85 border border-slate-800 p-4 space-y-1.5"
          >
            <h3 className="text-base font-bold text-emerald-300">{item.title}</h3>
            <p className="text-sm text-slate-400 leading-relaxed">{item.text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

export function ProductionSection() {
  return (
    <section id="production" className="scroll-mt-20 space-y-4">
      <SectionLabel icon={<FaIndustry />}>Production</SectionLabel>
      <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
        {production.heading}
      </h2>

      <div className="space-y-2 max-w-3xl">
        {production.locationLine && (
          <p className="text-base font-semibold text-emerald-300">
            {production.locationLine}
          </p>
        )}
        <p className="text-sm text-slate-300 leading-relaxed">{production.intro}</p>
      </div>

      <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {production.steps.map((step, i) => (
          <li
            key={step.title}
            className="rounded-2xl bg-slate-900/85 border border-slate-800 p-4 space-y-1.5"
          >
            <div className="text-xs font-black text-emerald-400">
              STEP {i + 1}
            </div>
            <h3 className="text-sm font-bold text-white">{step.title}</h3>
            <p className="text-xs text-slate-400 leading-relaxed">{step.text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function SdgSection() {
  return (
    <section id="sdg" className="scroll-mt-20 space-y-4">
      <SectionLabel icon={<FaGlobe />}>Sustainability</SectionLabel>
      <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
        {sdg.heading}
      </h2>
      <p className="text-sm text-slate-300 leading-relaxed max-w-3xl">{sdg.intro}</p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {sdg.goals.map((goal) => (
          <div
            key={goal.number}
            className="rounded-2xl bg-slate-900/85 border border-slate-800 p-4 flex gap-4"
          >
            <div
              className="w-12 h-12 shrink-0 rounded-lg flex items-center justify-center text-lg font-black text-white"
              style={{ backgroundColor: goal.color }}
            >
              {goal.number}
            </div>
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-white">
                SDG {goal.number}: {goal.name}
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed">{goal.text}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export function InvestmentSection() {
  const stats = investment.stats.filter((s) => s.value);

  return (
    <section id="invest" className="scroll-mt-20 space-y-4">
      <SectionLabel icon={<FaChartLine />}>Investment</SectionLabel>
      <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
        {investment.heading}
      </h2>

      <div className="space-y-2 max-w-3xl">
        <p className="text-sm text-slate-300 leading-relaxed">{investment.intro}</p>
        {investment.stage && (
          <p className="text-sm font-semibold text-emerald-300">{investment.stage}</p>
        )}
      </div>

      {stats.length > 0 && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {stats.map((s) => (
            <div
              key={s.label}
              className="rounded-2xl bg-slate-900/85 border border-slate-800 p-4"
            >
              <div className="text-2xl font-black text-white">{s.value}</div>
              <div className="text-[11px] font-bold uppercase tracking-widest text-slate-500 mt-1">
                {s.label}
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-slate-900/85 border border-slate-800 p-4 space-y-2">
          <h3 className="text-base font-bold text-emerald-300">Our aims</h3>
          <ul className="space-y-1.5 text-sm text-slate-300 list-disc list-inside">
            {investment.aims.map((aim) => (
              <li key={aim}>{aim}</li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl bg-slate-900/85 border border-slate-800 p-4 space-y-3">
          <h3 className="text-base font-bold text-emerald-300">
            Where investment helps
          </h3>
          <ul className="space-y-2">
            {investment.opportunities.map((o) => (
              <li key={o.title} className="text-sm">
                <span className="font-bold text-white">{o.title}.</span>{' '}
                <span className="text-slate-400">{o.text}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="rounded-2xl bg-emerald-500/10 border border-emerald-500/30 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm text-slate-200">
          <FaHandshake className="text-emerald-400" />
          Interested in partnering with Haya Feeds?
        </div>
        {investment.contactEmail ? (
          <a
            href={`mailto:${investment.contactEmail}?subject=Haya%20Feeds%20investment%20enquiry`}
            className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-sm font-extrabold transition"
          >
            Contact us about investing
          </a>
        ) : (
          <span className="text-xs text-slate-400">
            Investor contact details will be shared here soon.
          </span>
        )}
      </div>
    </section>
  );
}