import {
  FaChartLine,
  FaGlobe,
  FaHandshake,
  FaIndustry,
  FaSeedling,
} from 'react-icons/fa6';
import { HAYA_FEEDS_CONTENT } from './hayaFeedsData';

const { about, whatWeDo, production, sdg, investment } = HAYA_FEEDS_CONTENT;

/*
  Background colours, from the top of the page to the bottom.
  Each slide fades from one colour to the next, so the page changes
  smoothly from deep green to lime to amber. Edit these to change the look.
*/
export const SLIDE_COLORS = [
  '#03140f', // 0  hero (deepest green)
  '#052e22', // 1  about
  '#064e3b', // 2  what we do
  '#14532d', // 3  production
  '#365314', // 4  SDGs
  '#3f6212', // 5  invest
  '#713f12', // 6  shop start
  '#78350f', // 7  shop end (amber)
];

export function Slide({
  id,
  from,
  to,
  children,
}: {
  id?: string;
  from: string;
  to: string;
  children: React.ReactNode;
}) {
  return (
    <section
      id={id}
      className="scroll-mt-16 min-h-screen flex items-center justify-center px-6 py-20"
      style={{ background: `linear-gradient(to bottom, ${from}, ${to})` }}
    >
      <div className="w-full max-w-6xl mx-auto">{children}</div>
    </section>
  );
}

function SlideHeading({
  icon,
  label,
  title,
  intro,
  accent,
}: {
  icon: React.ReactNode;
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

const card =
  'rounded-2xl bg-black/25 border border-white/10 backdrop-blur-sm p-6 text-center';

export function AboutSection() {
  return (
    <Slide id="about" from={SLIDE_COLORS[1]} to={SLIDE_COLORS[2]}>
      <SlideHeading
        icon={<FaSeedling />}
        label="About us"
        title={about.heading}
        accent="text-emerald-300"
      />
      <div className="space-y-5 max-w-3xl mx-auto text-center">
        {about.paragraphs.map((p) => (
          <p key={p.slice(0, 30)} className="text-base sm:text-lg text-white/85 leading-relaxed">
            {p}
          </p>
        ))}
      </div>
    </Slide>
  );
}

export function WhatWeDoSection() {
  return (
    <Slide id="what-we-do" from={SLIDE_COLORS[2]} to={SLIDE_COLORS[3]}>
      <SlideHeading
        icon={<FaSeedling />}
        label="What we do"
        title={whatWeDo.heading}
        accent="text-emerald-300"
      />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 max-w-4xl mx-auto">
        {whatWeDo.items.map((item) => (
          <div key={item.title} className={`${card} space-y-2`}>
            <h3 className="text-lg font-bold text-emerald-300">{item.title}</h3>
            <p className="text-sm text-white/75 leading-relaxed">{item.text}</p>
          </div>
        ))}
      </div>
    </Slide>
  );
}

export function ProductionSection() {
  return (
    <Slide id="production" from={SLIDE_COLORS[3]} to={SLIDE_COLORS[4]}>
      <SlideHeading
        icon={<FaIndustry />}
        label="Production"
        title={production.heading}
        intro={production.intro}
        accent="text-green-300"
      />

      {production.locationLine && (
        <p className="text-center text-lg font-semibold text-lime-300 mb-8">
          {production.locationLine}
        </p>
      )}

      <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {production.steps.map((step, i) => (
          <li key={step.title} className={`${card} space-y-2`}>
            <div className="text-xs font-black tracking-widest text-lime-300">
              STEP {i + 1}
            </div>
            <h3 className="text-base font-bold text-white">{step.title}</h3>
            <p className="text-xs text-white/70 leading-relaxed">{step.text}</p>
          </li>
        ))}
      </ol>
    </Slide>
  );
}

export function SdgSection() {
  return (
    <Slide id="sdg" from={SLIDE_COLORS[4]} to={SLIDE_COLORS[5]}>
      <SlideHeading
        icon={<FaGlobe />}
        label="Sustainability"
        title={sdg.heading}
        intro={sdg.intro}
        accent="text-lime-300"
      />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 max-w-4xl mx-auto">
        {sdg.goals.map((goal) => (
          <div key={goal.number} className={`${card} space-y-3`}>
            <div
              className="w-14 h-14 mx-auto rounded-xl flex items-center justify-center text-2xl font-black text-white"
              style={{ backgroundColor: goal.color }}
            >
              {goal.number}
            </div>
            <h3 className="text-base font-bold text-white">
              SDG {goal.number}: {goal.name}
            </h3>
            <p className="text-sm text-white/75 leading-relaxed">{goal.text}</p>
          </div>
        ))}
      </div>
    </Slide>
  );
}

export function InvestmentSection() {
  const stats = investment.stats.filter((s) => s.value);

  return (
    <Slide id="invest" from={SLIDE_COLORS[5]} to={SLIDE_COLORS[6]}>
      <SlideHeading
        icon={<FaChartLine />}
        label="Investment"
        title={investment.heading}
        intro={investment.intro}
        accent="text-lime-200"
      />

      {investment.stage && (
        <p className="text-center text-lg font-semibold text-amber-200 mb-8">
          {investment.stage}
        </p>
      )}

      {stats.length > 0 && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8 max-w-4xl mx-auto">
          {stats.map((s) => (
            <div key={s.label} className={card}>
              <div className="text-3xl font-black text-white">{s.value}</div>
              <div className="text-[11px] font-bold uppercase tracking-widest text-white/60 mt-1">
                {s.label}
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 max-w-4xl mx-auto">
        <div className={`${card} space-y-3`}>
          <h3 className="text-lg font-bold text-lime-200">Our aims</h3>
          <ul className="space-y-2 text-sm text-white/80">
            {investment.aims.map((aim) => (
              <li key={aim} className="pb-2 border-b border-white/10 last:border-0 last:pb-0">
                {aim}
              </li>
            ))}
          </ul>
        </div>

        <div className={`${card} space-y-3`}>
          <h3 className="text-lg font-bold text-lime-200">Where investment helps</h3>
          <ul className="space-y-2 text-sm">
            {investment.opportunities.map((o) => (
              <li key={o.title} className="pb-2 border-b border-white/10 last:border-0 last:pb-0">
                <span className="font-bold text-white">{o.title}.</span>{' '}
                <span className="text-white/75">{o.text}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mt-8 max-w-4xl mx-auto rounded-2xl bg-black/25 border border-amber-300/30 p-6 text-center space-y-3">
        <div className="flex items-center justify-center gap-2 text-base text-white">
          <FaHandshake className="text-amber-300" />
          Interested in partnering with Haya Feeds?
        </div>
        {investment.contactEmail ? (
          <a
            href={`mailto:${investment.contactEmail}?subject=Haya%20Feeds%20investment%20enquiry`}
            className="inline-block px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-sm font-extrabold transition"
          >
            Contact us about investing
          </a>
        ) : (
          <p className="text-xs text-white/60">
            Investor contact details will be shared here soon.
          </p>
        )}
      </div>
    </Slide>
  );
}