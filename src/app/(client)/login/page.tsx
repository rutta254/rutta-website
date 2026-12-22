'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { signIn } from 'next-auth/react';
import { FcGoogle } from 'react-icons/fc';
import { FaGithub, FaXTwitter, FaDiscord, FaLinkedin } from 'react-icons/fa6';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';

const ADMIN_EMAIL = 'the_subsaharan@proton.me';

// Same colours as the home page, so moving between them feels continuous.
const LOGIN_COLORS = ['#020617', '#06182b', '#0a2540'];

const inputClass =
  'w-full px-4 py-3 bg-slate-950/80 border border-white/10 rounded-xl text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400 transition text-sm';

const labelClass =
  'block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-2';

// Only allow redirects inside this site (blocks links like //evil.com).
function safeNext(value: string | null): string | null {
  if (!value) return null;
  if (!value.startsWith('/') || value.startsWith('//')) return null;
  return value;
}

function PasswordSignInForm({ next }: { next: string | null }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const cleanEmail = email.trim().toLowerCase();
      const res = await signIn('credentials', {
        email: cleanEmail,
        password,
        redirect: false,
      });

      if (res?.error) {
        setError('Incorrect email or password.');
        setLoading(false);
      } else {
        const fallback = cleanEmail === ADMIN_EMAIL ? '/admin' : '/hub';
        window.location.href = next ?? fallback;
      }
    } catch {
      setError('Something went wrong. Please try again.');
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <label className={labelClass}>Sign in with password</label>
      <input
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Email address"
        autoComplete="email"
        required
        className={inputClass}
      />
      <input
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder="Password"
        autoComplete="current-password"
        required
        className={inputClass}
      />
      <button
        type="submit"
        disabled={loading}
        className="w-full py-3.5 bg-white/10 hover:bg-white/15 border border-white/10 text-white font-bold text-sm rounded-xl transition disabled:opacity-60"
      >
        {loading ? 'Signing in...' : 'Sign in with password'}
      </button>
      {error && <p className="text-xs text-center text-rose-400">{error}</p>}
      <div className="text-center">
        <Link
          href="/forgot-password"
          className="text-xs text-slate-400 hover:text-cyan-300 transition"
        >
          Forgot password?
        </Link>
      </div>
    </form>
  );
}

function EmailLinkForm({ next }: { next: string | null }) {
  const [email, setEmail] = useState('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setStatusMessage(null);
    setIsError(false);

    try {
      const trimmedEmail = email.trim().toLowerCase();
      const isAdmin = trimmedEmail === ADMIN_EMAIL;

      const result = await signIn('email', {
        email: trimmedEmail,
        callbackUrl: next ?? (isAdmin ? '/admin' : '/hub'),
        redirect: false,
      });

      if (result?.error) {
        setIsError(true);
        setStatusMessage('Could not send the link. Please check the address and try again.');
      } else {
        setStatusMessage('Link sent! Check your inbox.');
      }
    } catch {
      setIsError(true);
      setStatusMessage('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div>
        <label htmlFor="email-link" className={labelClass}>
          New here? Get a sign-in link by email
        </label>
        <input
          id="email-link"
          name="email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Enter your email address"
          className={inputClass}
          required
        />
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full py-3.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-extrabold text-sm rounded-xl transition shadow-lg shadow-cyan-500/20 disabled:opacity-60"
      >
        {loading ? 'Sending Magic Link...' : 'Send Magic Sign-In Link'}
      </button>

      {statusMessage && (
        <p className={`text-xs text-center ${isError ? 'text-rose-400' : 'text-emerald-400'}`}>
          {statusMessage}
        </p>
      )}
    </form>
  );
}

type Provider = 'google' | 'github' | 'twitter' | 'linkedin' | 'discord';

const providers: {
  id: Provider;
  label: string;
  icon: React.ReactNode;
  color: string;
}[] = [
  {
    id: 'google',
    label: 'Google',
    icon: <FcGoogle className="text-xl" />,
    color: 'hover:border-slate-400',
  },
  {
    id: 'github',
    label: 'GitHub',
    icon: <FaGithub className="text-xl text-white" />,
    color: 'hover:border-slate-400',
  },
  {
    id: 'twitter',
    label: 'X',
    icon: <FaXTwitter className="text-xl text-white" />,
    color: 'hover:border-white/50',
  },
  {
    id: 'linkedin',
    label: 'LinkedIn',
    icon: <FaLinkedin className="text-xl text-blue-400" />,
    color: 'hover:border-blue-500',
  },
  {
    id: 'discord',
    label: 'Discord',
    icon: <FaDiscord className="text-xl text-indigo-400" />,
    color: 'hover:border-indigo-500',
  },
];

function Divider({ text }: { text: string }) {
  return (
    <div className="flex items-center">
      <div className="flex-grow border-t border-white/10" />
      <span className="px-3 text-xs text-slate-400 uppercase tracking-widest">{text}</span>
      <div className="flex-grow border-t border-white/10" />
    </div>
  );
}

function LoginContent() {
  const searchParams = useSearchParams();
  const next = safeNext(searchParams.get('next'));

  const handleSocialLogin = async (provider: Provider) => {
    await signIn(provider, { callbackUrl: next ?? '/hub' });
  };

  return (
    <div
      className="min-h-screen flex flex-col text-slate-50 overflow-x-hidden"
      style={{ backgroundColor: LOGIN_COLORS[0] }}
    >
      <SiteHeader
        initials="RG"
        nameFirst="Rutta"
        nameSecond="Group"
        accent="cyan"
        backHref="/"
        backLabel="Back to Home"
      />

      <main
        className="flex-1 flex items-center justify-center px-6 py-12"
        style={{
          background: `linear-gradient(to bottom, ${LOGIN_COLORS[0]}, ${LOGIN_COLORS[1]}, ${LOGIN_COLORS[2]})`,
        }}
      >
        <div className="w-full max-w-md space-y-6">
          <div className="text-center space-y-2">
            <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-white">
              Login{' '}
              <span className="bg-gradient-to-r from-cyan-400 via-sky-300 to-emerald-300 bg-clip-text text-transparent">
                / Register
              </span>
            </h1>
            <p className="text-sm text-white/70">
              Sign in to your account, or create one in a few seconds.
            </p>
          </div>

          <div className="rounded-2xl bg-black/25 border border-white/10 backdrop-blur-sm p-6 sm:p-8 space-y-6 shadow-2xl">
            <PasswordSignInForm next={next} />

            <Divider text="or" />

            <EmailLinkForm next={next} />

            <Divider text="Sign in with" />

            <div className="grid grid-cols-5 gap-2">
              {providers.map(({ id, label, icon, color }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleSocialLogin(id)}
                  title={`Sign in with ${label}`}
                  className={`flex flex-col items-center justify-center gap-1.5 py-3 px-1 bg-slate-950/60 hover:bg-white/10 border border-white/10 ${color} rounded-xl transition`}
                >
                  {icon}
                  <span className="text-[9px] font-semibold text-slate-300">{label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </main>

      <SiteFooter name="Rutta Group" background={LOGIN_COLORS[2]} />
    </div>
  );
}

export default function ClientLoginPage() {
  // useSearchParams must sit inside a Suspense boundary in the Next.js app router.
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-950" />}>
      <LoginContent />
    </Suspense>
  );
}