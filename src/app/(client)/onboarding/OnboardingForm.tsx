'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { signOut } from 'next-auth/react';

export default function OnboardingForm({
  userName,
  userEmail,
}: {
  userName: string;
  userEmail: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    phone: '',
    company: '',
    country: '',
    userType: 'CLIENT',
    password: '',
    confirmPassword: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (form.password && form.password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/user/complete-profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: form.phone,
          company: form.company,
          country: form.country,
          userType: form.userType,
          password: form.password,
        }),
      });
      if (res.ok) {
        router.push('/hub');
        router.refresh();
      } else {
        setError('Could not save your details. Please try again.');
      }
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Cancel clears the session completely
  const handleCancel = async () => {
    setCancelling(true);
    await signOut({ callbackUrl: '/login' });
  };

  const inputClass =
    'w-full px-4 py-3 bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-cyan-500 text-sm';
  const labelClass =
    'block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2';

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-8 space-y-6">
        <div className="text-center space-y-2">
          <h1 className="text-2xl font-black text-cyan-400">Welcome to Rutta Group</h1>
          <p className="text-sm text-slate-400">
            Hi {userName.split(' ')[0]}, complete your profile to continue.
          </p>
          {userEmail && (
            <p className="text-xs text-slate-500">
              Signing in as <span className="text-slate-300">{userEmail}</span>
            </p>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className={labelClass}>Phone Number</label>
            <input
              type="tel"
              placeholder="+254 700 000 000"
              value={form.phone}
              onChange={e => setForm({ ...form, phone: e.target.value })}
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass}>Company / Organization</label>
            <input
              type="text"
              placeholder="Your company or leave blank"
              value={form.company}
              onChange={e => setForm({ ...form, company: e.target.value })}
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass}>Country</label>
            <input
              type="text"
              placeholder="Kenya"
              value={form.country}
              onChange={e => setForm({ ...form, country: e.target.value })}
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass}>I am joining as</label>
            <select
              value={form.userType}
              onChange={e => setForm({ ...form, userType: e.target.value })}
              className={inputClass}
            >
              <option value="CLIENT">Client — I need engineering or design services</option>
              <option value="STUDENT">Student — I am here to learn</option>
            </select>
          </div>

          <div>
            <label className={labelClass}>Create a Password (optional)</label>
            <input
              type="password"
              placeholder="At least 8 characters"
              autoComplete="new-password"
              value={form.password}
              onChange={e => setForm({ ...form, password: e.target.value })}
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass}>Confirm Password</label>
            <input
              type="password"
              autoComplete="new-password"
              value={form.confirmPassword}
              onChange={e => setForm({ ...form, confirmPassword: e.target.value })}
              className={inputClass}
            />
          </div>

          {error && <p className="text-xs text-center text-rose-400">{error}</p>}

          <button
            type="submit"
            disabled={loading || cancelling}
            className="w-full py-3.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-sm rounded-xl transition disabled:opacity-50"
          >
            {loading ? 'Saving...' : 'Complete Registration →'}
          </button>
        </form>

        <div className="text-center">
          <button
            onClick={handleCancel}
            disabled={loading || cancelling}
            className="text-xs text-slate-500 hover:text-red-400 transition disabled:opacity-50"
          >
            {cancelling ? 'Signing out...' : '← Cancel and sign out'}
          </button>
        </div>
      </div>
    </div>
  );
}