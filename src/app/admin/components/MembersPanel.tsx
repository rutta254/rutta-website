'use client';

import { useCallback, useEffect, useState } from 'react';
import AccessRequests from './AccessRequests';

type Member = {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
  clientNumber: number | null;
  phone: string | null;
  company: string | null;
  country: string | null;
  profileComplete: boolean;
  hasPassword: boolean;
  createdAt: string;
  lastSeenAt: string | null;
};

type ListResponse = {
  members: Member[];
  total: number;
  page: number;
  totalPages: number;
};

const inputClass =
  'w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-white focus:outline-none focus:border-cyan-500 text-sm';

function timeAgo(iso: string | null): string {
  if (!iso) return 'Never';
  const seconds = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (seconds < 60) return 'Just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)} min ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)} h ago`;
  return `${Math.floor(seconds / 86400)} d ago`;
}

export default function MembersPanel() {
  const [data, setData] = useState<ListResponse | null>(null);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: '',
    phone: '',
    company: '',
    country: '',
    role: 'CLIENT',
  });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const params = new URLSearchParams({ page: String(page) });
      if (query) params.set('q', query);
      const res = await fetch(`/api/admin/members?${params.toString()}`, {
        cache: 'no-store',
      });
      if (!res.ok) throw new Error('failed');
      setData(await res.json());
      setError(null);
    } catch {
      setError('Could not load members. Please refresh the page.');
    }
  }, [page, query]);

  useEffect(() => {
    load();
  }, [load]);

  const startEdit = (m: Member) => {
    setEditingId(m.id);
    setNotice(null);
    setForm({
      name: m.name ?? '',
      phone: m.phone ?? '',
      company: m.company ?? '',
      country: m.country ?? '',
      role: m.role === 'STUDENT' ? 'STUDENT' : 'CLIENT',
    });
  };

  const saveEdit = async () => {
    if (!editingId) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/members/${editingId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const body = await res.json().catch(() => ({}));
      if (res.ok) {
        setNotice('Member updated.');
        setEditingId(null);
        await load();
      } else {
        setNotice(body.error || 'Could not update the member.');
      }
    } catch {
      setNotice('Something went wrong. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const removeMember = async (m: Member) => {
    const ok = window.confirm(
      `Delete ${m.email ?? 'this member'}? This removes their account and cannot be undone.`
    );
    if (!ok) return;

    try {
      const res = await fetch(`/api/admin/members/${m.id}`, { method: 'DELETE' });
      const body = await res.json().catch(() => ({}));
      if (res.ok) {
        setNotice('Member deleted.');
        if (data && data.members.length === 1 && page > 1) {
          setPage(page - 1);
        } else {
          await load();
        }
      } else {
        setNotice(body.error || 'Could not delete the member.');
      }
    } catch {
      setNotice('Something went wrong. Please try again.');
    }
  };

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    setQuery(search.trim());
  };

  if (error && !data) {
    return <p className="text-center text-sm text-rose-400">{error}</p>;
  }

  if (!data) {
    return <p className="text-center text-sm text-slate-500">Loading members...</p>;
  }

  return (
    <div className="space-y-4">
      <AccessRequests />
      <form onSubmit={submitSearch} className="flex gap-2">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by email, name, company or phone"
          className={inputClass}
        />
        <button
          type="submit"
          className="px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-sm transition"
        >
          Search
        </button>
      </form>

      <div className="flex items-center justify-between text-xs text-slate-500">
        <span>
          {data.total} member{data.total === 1 ? '' : 's'}
          {query ? ` matching "${query}"` : ''}
        </span>
        {notice && <span className="text-cyan-400">{notice}</span>}
      </div>

      <div className="rounded-xl bg-slate-950 border border-slate-800 divide-y divide-slate-800">
        {data.members.length === 0 && (
          <p className="p-4 text-sm text-slate-500">No members found.</p>
        )}

        {data.members.map((m) => (
          <div key={m.id} className="p-3 space-y-2">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold text-slate-100">
                  {m.email ?? 'No email'}
                  {m.clientNumber !== null && (
                    <span className="ml-2 text-xs font-normal text-slate-500">
                      No. {m.clientNumber}
                    </span>
                  )}
                </div>
                <div className="mt-0.5 text-xs text-slate-500">
                  {m.name || 'No name'} · {m.role}
                  {m.company ? ` · ${m.company}` : ''}
                  {m.country ? ` · ${m.country}` : ''}
                  {m.phone ? ` · ${m.phone}` : ''}
                </div>
                <div className="mt-0.5 text-xs text-slate-600">
                  Joined {new Date(m.createdAt).toLocaleDateString()} · Last seen{' '}
                  {timeAgo(m.lastSeenAt)} ·{' '}
                  {m.hasPassword ? 'Has password' : 'No password'} ·{' '}
                  {m.profileComplete ? 'Profile complete' : 'Profile incomplete'}
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => (editingId === m.id ? setEditingId(null) : startEdit(m))}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition"
                >
                  {editingId === m.id ? 'Close' : 'Edit'}
                </button>
                <button
                  type="button"
                  onClick={() => removeMember(m)}
                  className="px-3 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 text-xs font-bold transition"
                >
                  Delete
                </button>
              </div>
            </div>

            {editingId === m.id && (
              <div className="grid gap-2 rounded-lg bg-slate-900 border border-slate-800 p-3 sm:grid-cols-2">
                <input
                  type="text"
                  placeholder="Name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className={inputClass}
                />
                <input
                  type="tel"
                  placeholder="Phone"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className={inputClass}
                />
                <input
                  type="text"
                  placeholder="Company"
                  value={form.company}
                  onChange={(e) => setForm({ ...form, company: e.target.value })}
                  className={inputClass}
                />
                <input
                  type="text"
                  placeholder="Country"
                  value={form.country}
                  onChange={(e) => setForm({ ...form, country: e.target.value })}
                  className={inputClass}
                />
                <select
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                  className={inputClass}
                >
                  <option value="CLIENT">Client</option>
                  <option value="STUDENT">Student</option>
                </select>
                <button
                  type="button"
                  onClick={saveEdit}
                  disabled={saving}
                  className="px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-sm transition disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Save changes'}
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      {data.totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-slate-400">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage(page - 1)}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 transition"
          >
            &larr; Previous
          </button>
          <span>
            Page {data.page} of {data.totalPages}
          </span>
          <button
            type="button"
            disabled={page >= data.totalPages}
            onClick={() => setPage(page + 1)}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 transition"
          >
            Next &rarr;
          </button>
        </div>
      )}
    </div>
  );
}