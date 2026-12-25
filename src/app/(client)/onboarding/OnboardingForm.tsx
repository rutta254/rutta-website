'use client';

import { useState, type FormEvent } from 'react';
import { getCsrfToken, signOut } from 'next-auth/react';
import { SITE_SECTIONS } from '@/lib/sections';

export default function OnboardingForm({ userName, userEmail }: { userName: string; userEmail: string }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sections, setSections] = useState<string[]>([]);
  const [form, setForm] = useState({
    phone: '', company: '', country: '', userType: 'CLIENT',
    reason: '', password: '', confirmPassword: '',
  });

  const set = (key: keyof typeof form, value: string) => setForm((f) => ({ ...f, [key]: value }));

  const toggle = (key: string) =>
    setSections((s) => (s.includes(key) ? s.filter((k) => k !== key) : [...s, key]));

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (sections.length === 0) return setError('Choose at least one section.');
    if (!form.reason.trim()) return setError('Tell us why you would like access.');
    if (form.password && form.password.length < 8) return setError('Password must be at least 8 characters.');
    if (form.password !== form.confirmPassword) return setError('Passwords do not match.');

    setLoading(true);
    try {
      const res = await fetch('/api/user/complete-profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, sections }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || 'Could not send your request. Please try again.');
        setLoading(false);
        return;
      }
      // Refresh the login session so the site knows the profile is complete
      const csrfToken = await getCsrfToken();
      await fetch('/api/auth/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ csrfToken, data: {} }),
      });
      window.location.assign('/hub');
    } catch {
      setError('Something went wrong. Please try again.');
      setLoading(false);
    }
  };

  const input = 'w-full px-4 py-3 bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-cyan-500 text-sm';
  const label = 'block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2';

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-8 space-y-6">
        <div className="text-center space-y-2">
          <h1 className="text-2xl font-black text-cyan-400">Request Access</h1>
          <p className="text-sm text-slate-400">Hi {userName.split(' ')[0]}, tell us what you need.</p>
          {userEmail && <p className="text-xs text-slate-500">Signing in as {userEmail}</p>}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className={label}>Phone Number</label>
            <input type="tel" className={input} value={form.phone} onChange={(e) => set('phone', e.target.value)} />
          </div>
          <div>
            <label className={label}>Company / Organization</label>
            <input className={input} value={form.company} onChange={(e) => set('company', e.target.value)} />
          </div>
          <div>
            <label className={label}>Country</label>
            <input className={input} value={form.country} onChange={(e) => set('country', e.target.value)} />
          </div>
          <div>
            <label className={label}>I am joining as</label>
            <select className={input} value={form.userType} onChange={(e) => set('userType', e.target.value)}>
              <option value="CLIENT">Client</option>
              <option value="STUDENT">Student</option>
            </select>
          </div>
          <div>
            <label className={label}>I would like access to</label>
            <div className="grid grid-cols-2 gap-2">
              {SITE_SECTIONS.map((s) => (
                <label key={s.key} className="flex items-center gap-2 text-xs text-slate-300">
                  <input type="checkbox" checked={sections.includes(s.key)} onChange={() => toggle(s.key)} />
                  {s.label}
                </label>
              ))}
            </div>
          </div>
          <div>
            <label className={label}>Your inquiry</label>
            <textarea rows={3} maxLength={1000} className={input} value={form.reason} onChange={(e) => set('reason', e.target.value)} />
          </div>
          <div>
            <label className={label}>Create a Password (optional)</label>
            <input type="password" autoComplete="new-password" className={input} value={form.password} onChange={(e) => set('password', e.target.value)} />
          </div>
          <div>
            <label className={label}>Confirm Password</label>
            <input type="password" autoComplete="new-password" className={input} value={form.confirmPassword} onChange={(e) => set('confirmPassword', e.target.value)} />
          </div>

          {error && <p className="text-xs text-center text-rose-400">{error}</p>}

          <button type="submit" disabled={loading} className="w-full py-3.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-sm rounded-xl disabled:opacity-50">
            {loading ? 'Sending...' : 'Send Request →'}
          </button>
        </form>

        <div className="text-center">
          <button onClick={() => signOut({ callbackUrl: '/login' })} className="text-xs text-slate-500 hover:text-red-400">
            ← Cancel and sign out
          </button>
        </div>
      </div>
    </div>
  );
}