'use client';

import { useState } from 'react';
import Link from 'next/link';

export const dynamic = 'force-dynamic';

const inputClass =
  'w-full px-4 py-3 bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-cyan-500 transition text-sm';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
    } finally {
      setSent(true);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-center items-center p-6">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-8 shadow-2xl space-y-6">
        <h1 className="text-2xl font-black tracking-wider text-cyan-400 text-center">
          RUTTA GROUP
        </h1>

        {sent ? (
          <p className="text-sm text-emerald-400 text-center">
            If an account exists for that email, a reset link is on its way. Check your inbox
            and spam folder.
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3">
            <label
              htmlFor="forgot-email"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2"
            >
              Reset your password
            </label>
            <input
              id="forgot-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email address"
              className={inputClass}
              required
            />
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-sm rounded-xl transition disabled:opacity-60"
            >
              {loading ? 'Sending...' : 'Send reset link'}
            </button>
          </form>
        )}

        <div className="text-center text-xs">
          <Link href="/login" className="text-slate-500 hover:text-slate-300 transition">
            &larr; Back to sign in
          </Link>
        </div>
      </div>
    </div>
  );
}