'use client';

import { useState } from 'react';
import Link from 'next/link';
import { signIn } from 'next-auth/react';
import { FcGoogle } from 'react-icons/fc';
import { FaGithub, FaXTwitter, FaDiscord, FaLinkedin } from 'react-icons/fa6';

export const dynamic = 'force-dynamic';

const ADMIN_EMAIL = 'the_subsaharan@proton.me';

const inputClass =
  'w-full px-4 py-3 bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-cyan-500 transition text-sm';

function EmailSignInForm() {
  const [email, setEmail] = useState('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setStatusMessage(null);
    setIsError(false);

    try {
      const trimmedEmail = email.trim().toLowerCase();
      const isAdmin = trimmedEmail === ADMIN_EMAIL;

      const result = await signIn('email', {
        email: trimmedEmail,
        callbackUrl: isAdmin ? '/admin' : '/hub',
        redirect: false,
      });

      if (result?.error) {
        setIsError(true);
        setStatusMessage('Could not send magic link. Please check your email and SMTP configuration.');
      } else {
        setStatusMessage(
          isAdmin
            ? 'Admin magic link sent! Check your Proton inbox.'
            : 'Magic sign-in link sent! Check your inbox (and spam folder) and click the link to continue.'
        );
      }
    } catch {
      setIsError(true);
      setStatusMessage('Something went wrong while requesting the sign-in link.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleEmailSubmit} className="space-y-3">
      <div>
        <label
          htmlFor="magic-link-email"
          className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2"
        >
          New here? Get a sign-in link by email
        </label>
        <input
          id="magic-link-email"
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
        className="w-full py-3.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-sm rounded-xl transition shadow-lg shadow-cyan-500/20 disabled:opacity-60"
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

function PasswordSignInForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await signIn('credentials', {
        email: email.trim().toLowerCase(),
        password,
        redirect: false,
      });

      if (res?.error) {
        setError('Incorrect email or password.');
        setLoading(false);
      } else {
        window.location.href = '/hub';
      }
    } catch {
      setError('Something went wrong. Please try again.');
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
        Already registered? Sign in with password
      </label>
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
        className="w-full py-3.5 bg-slate-800 hover:bg-slate-700 text-white font-bold text-sm rounded-xl transition disabled:opacity-60"
      >
        {loading ? 'Signing in...' : 'Sign in with password'}
      </button>
      {error && <p className="text-xs text-center text-rose-400">{error}</p>}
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
    color: 'hover:border-slate-500',
  },
  {
    id: 'github',
    label: 'GitHub',
    icon: <FaGithub className="text-xl text-white" />,
    color: 'hover:border-slate-500',
  },
  {
    id: 'twitter',
    label: 'X',
    icon: <FaXTwitter className="text-xl text-white" />,
    color: 'hover:border-white/40',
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

export default function ClientLoginPage() {
  const handleSocialLogin = async (provider: Provider) => {
    await signIn(provider, { callbackUrl: '/hub' });
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-center items-center p-6">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-8 shadow-2xl space-y-6">
        <div className="text-center space-y-2">
          <h1 className="text-2xl font-black tracking-wider text-cyan-400">RUTTA GROUP</h1>
          <p className="text-xs text-slate-400">
            Sign in with your email and password, a magic email link, or a connected provider.
          </p>
        </div>

        <PasswordSignInForm />

        <div className="flex items-center">
          <div className="flex-grow border-t border-slate-800" />
          <span className="px-3 text-xs text-slate-500 uppercase tracking-widest">or</span>
          <div className="flex-grow border-t border-slate-800" />
        </div>

        <EmailSignInForm />

        <div className="flex items-center">
          <div className="flex-grow border-t border-slate-800" />
          <span className="px-3 text-xs text-slate-500 uppercase tracking-widest">
            Sign in with
          </span>
          <div className="flex-grow border-t border-slate-800" />
        </div>

        <div className="grid grid-cols-5 gap-2">
          {providers.map(({ id, label, icon, color }) => (
            <button
              key={id}
              type="button"
              onClick={() => handleSocialLogin(id)}
              title={`Sign in with ${label}`}
              className={`flex flex-col items-center justify-center gap-1.5 py-3 px-1 bg-slate-950 hover:bg-slate-800 border border-slate-800 ${color} rounded-xl transition`}
            >
              {icon}
              <span className="text-[9px] font-semibold text-slate-400">{label}</span>
            </button>
          ))}
        </div>

        <div className="text-center text-xs text-slate-400 pt-2">
          <Link href="/" className="text-slate-500 hover:text-slate-300 transition">
            &larr; Return to Rutta Group Gateway
          </Link>
        </div>
      </div>
    </div>
  );
}