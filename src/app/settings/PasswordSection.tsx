'use client';

import { useEffect, useState } from 'react';

const inputClass =
  'w-full px-4 py-3 bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-cyan-500 transition text-sm';

const labelClass =
  'block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2';

export default function PasswordSection() {
  const [hasPassword, setHasPassword] = useState<boolean | null>(null);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch('/api/user/set-password')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => setHasPassword(data ? Boolean(data.hasPassword) : false))
      .catch(() => setHasPassword(false));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setIsError(false);

    if (newPassword.length < 8) {
      setIsError(true);
      setMessage('Password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setIsError(true);
      setMessage('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/user/set-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json().catch(() => ({}));

      if (res.ok) {
        setMessage(hasPassword ? 'Password changed.' : 'Password set. You can now sign in with it.');
        setHasPassword(true);
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      } else {
        setIsError(true);
        setMessage(data.error || 'Could not save your password.');
      }
    } catch {
      setIsError(true);
      setMessage('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (hasPassword === null) return null;

  return (
    <section className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
      <h2 className="text-lg font-bold text-cyan-400">
        {hasPassword ? 'Change password' : 'Set a password'}
      </h2>

      <form onSubmit={handleSubmit} className="space-y-3">
        {hasPassword && (
          <div>
            <label className={labelClass}>Current password</label>
            <input
              type="password"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className={inputClass}
              required
            />
          </div>
        )}

        <div>
          <label className={labelClass}>New password</label>
          <input
            type="password"
            autoComplete="new-password"
            placeholder="At least 8 characters"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className={inputClass}
            required
          />
        </div>

        <div>
          <label className={labelClass}>Confirm new password</label>
          <input
            type="password"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className={inputClass}
            required
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-sm rounded-xl transition disabled:opacity-60"
        >
          {loading ? 'Saving...' : hasPassword ? 'Change password' : 'Set password'}
        </button>

        {message && (
          <p className={`text-xs text-center ${isError ? 'text-rose-400' : 'text-emerald-400'}`}>
            {message}
          </p>
        )}
      </form>
    </section>
  );
}