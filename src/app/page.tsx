import Link from 'next/link';
import AdminViewBanner from '@/components/AdminViewBanner';
import SiteFooter from '@/components/SiteFooter';
import SiteHeader from '@/components/SiteHeader';
import { Slide, SlideHeading, card } from '@/components/Slide';
import { getIsAdmin } from '@/lib/isAdmin';

export const dynamic = 'force-dynamic';

// Background colours for the home page, top to bottom (deep navy fading to teal-blue).
const HOME_COLORS = ['#020617', '#06182b', '#0a2540', '#0c3350'];

type Business = {
  name: string;
  initials: string;
  text: string;
  href: string | null; // null = coming soon
  badge: string;
  hover: string;
  link: string;
};

const BUSINESSES: Business[] = [
  {
    name: 'Meraki Ranch',
    initials: 'MR',
    text: 'Explore the ranch, its offerings and investment opportunities.',
    href: '/meraki-ranch',
    badge: 'bg-amber-500/15 border-amber-400/30 text-amber-300',
    hover: 'hover:border-amber-400/50',
    link: 'text-amber-300',
  },
  {
    name: 'Haya Structures',
    initials: 'HS',
    text: 'Structural analysis, design tools, consultancy and projects.',
    href: '/haya-structures',
    badge: 'bg-sky-500/15 border-sky-400/30 text-sky-300',
    hover: 'hover:border-sky-400/50',
    link: 'text-sky-300',
  },
  {
    name: 'Haya Feeds',
    initials: 'HF',
    text: 'Quality animal feeds, with ordering and investment information.',
    href: '/haya-feeds',
    badge: 'bg-emerald-500/15 border-emerald-400/30 text-emerald-300',
    hover: 'hover:border-emerald-400/50',
    link: 'text-emerald-300',
  },
  {
    name: 'Cloudmore',
    initials: 'CM',
    text: 'Browse the Cloudmore collections and store.',
    href: '/cloudmore-collections',
    badge: 'bg-violet-500/15 border-violet-400/30 text-violet-300',
    hover: 'hover:border-violet-400/50',
    link: 'text-violet-300',
  },
  {
    name: 'Art4u',
    initials: 'A4',
    text: 'Coming soon.',
    href: null,
    badge: 'bg-rose-500/15 border-rose-400/30 text-rose-300',
    hover: '',
    link: 'text-rose-300',
  },
];

export default async function RuttaGroupHome() {
  const { session, isAdmin } = await getIsAdmin();
  const loggedIn = Boolean(session);

  return (
    <div
      className="min-h-screen text-slate-50 overflow-x-hidden"
      style={{ backgroundColor: HOME_COLORS[0] }}
    >
      <SiteHeader
        initials="RG"
        nameFirst="Rutta"
        nameSecond="Group"
        accent="cyan"
        showBack={false}
        nav={[{ href: '#businesses', label: 'Our businesses' }]}
        cta={
          loggedIn
            ? { href: '/hub', label: 'Open Hub' }
            : { href: '/login', label: 'Login / Register' }
        }
      />

      {isAdmin && <AdminViewBanner href="/admin" label="Open Admin Session" />}

      <main>
        {/* Slide 1: welcome */}
        <Slide from={HOME_COLORS[0]} to={HOME_COLORS[1]}>
          <div className="text-center space-y-6 max-w-3xl mx-auto">
            <span className="inline-block px-3.5 py-1 text-xs font-bold uppercase tracking-widest bg-cyan-950 text-cyan-400 border border-cyan-800 rounded-full">
              Unified Enterprise Portal
            </span>
            <h1 className="text-4xl sm:text-6xl font-black tracking-tight text-white leading-[1.08]">
              Welcome to{' '}
              <span className="bg-gradient-to-r from-cyan-400 via-sky-300 to-emerald-300 bg-clip-text text-transparent">
                Rutta Group
              </span>
            </h1>
            <p className="text-white/80 text-base sm:text-lg leading-relaxed">
              The central ecosystem connecting Meraki Ranch, Haya Structures,
              Haya Feeds, Cloudmore and Art4u.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link
                href={loggedIn ? '/hub' : '/login'}
                className="px-6 py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-sm font-extrabold transition shadow-lg shadow-cyan-500/20"
              >
                {loggedIn ? 'Open Hub' : 'Client Login / Register'}
              </Link>
              <a
                href="#businesses"
                className="px-6 py-3 rounded-xl bg-white/5 hover:bg-white/10 text-white border border-white/15 text-sm font-semibold transition"
              >
                See our businesses
              </a>
            </div>
          </div>
        </Slide>

        {/* Slide 2: the businesses */}
        <Slide id="businesses" from={HOME_COLORS[1]} to={HOME_COLORS[2]}>
          <SlideHeading
            label="Our businesses"
            title="One group, many ventures"
            intro={
              loggedIn
                ? 'Choose a business to open its page.'
                : 'Log in or register to open any of our business pages.'
            }
            accent="text-cyan-300"
          />

          <div className="flex flex-wrap justify-center gap-5 max-w-5xl mx-auto">
            {BUSINESSES.map((b) => {
              const body = (
                <div
                  className={`${card} h-full space-y-3 border transition ${b.hover} ${
                    b.href ? 'hover:-translate-y-1' : 'opacity-70'
                  }`}
                >
                  <span
                    className={`w-12 h-12 mx-auto rounded-xl border flex items-center justify-center font-black text-sm ${b.badge}`}
                  >
                    {b.initials}
                  </span>
                  <h3 className="text-lg font-bold text-white">{b.name}</h3>
                  <p className="text-sm text-white/70 leading-relaxed">{b.text}</p>
                  {b.href && (
                    <span className={`inline-block text-xs font-bold uppercase tracking-wider ${b.link}`}>
                      {loggedIn ? 'Open' : 'Log in to open'} &rarr;
                    </span>
                  )}
                </div>
              );

              const width = 'w-full sm:w-[calc(50%-0.625rem)] lg:w-[calc(33.333%-0.85rem)]';

              return b.href ? (
                <Link
                  key={b.name}
                  href={loggedIn ? b.href : `/login?next=${b.href}`}
                  className={width}
                >
                  {body}
                </Link>
              ) : (
                <div key={b.name} className={width}>
                  {body}
                </div>
              );
            })}
          </div>
        </Slide>

        {/* Slide 3: join */}
        <Slide id="join" compact from={HOME_COLORS[2]} to={HOME_COLORS[3]}>
          <div className="text-center space-y-5 max-w-2xl mx-auto">
            <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-white">
              {loggedIn ? 'Welcome back' : 'Ready to join?'}
            </h2>
            <p className="text-sm sm:text-base text-white/75 leading-relaxed">
              {loggedIn
                ? 'Your hub has everything in one place.'
                : 'Create an account to order, invest, use our tools and keep your details in one place.'}
            </p>
            <Link
              href={loggedIn ? '/hub' : '/login'}
              className="inline-block px-7 py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-sm font-extrabold transition shadow-lg shadow-cyan-500/20"
            >
              {loggedIn ? 'Go to Hub' : 'Client Login / Register'}
            </Link>
          </div>
        </Slide>
      </main>

      <SiteFooter name="Rutta Group" background={HOME_COLORS[3]} />
    </div>
  );
}