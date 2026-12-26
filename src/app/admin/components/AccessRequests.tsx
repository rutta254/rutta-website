'use client';

import { useEffect, useState } from 'react';
import { SITE_SECTIONS } from '@/lib/sections';

type Row = {
  id: string;
  email: string | null;
  accessStatus: string | null;
  accessReason: string | null;
  requestedSections: string[];
  allowedSections: string[];
};

export default function AccessRequests() {
  const [rows, setRows] = useState<Row[]>([]);
  const [picked, setPicked] = useState<Record<string, string[]>>({});
  const [message, setMessage] = useState('');

  const load = async () => {
    const res = await fetch('/api/admin/members/access', { cache: 'no-store' });
    if (!res.ok) return setMessage('Could not load access requests.');
    const members: Row[] = (await res.json()).members;
    members.sort((a, b) => Number(b.accessStatus === 'PENDING') - Number(a.accessStatus === 'PENDING'));
    setRows(members);
    setPicked(Object.fromEntries(members.map((m) => [
      m.id,
      m.accessStatus === 'PENDING'
        ? m.requestedSections
        : m.accessStatus === null && m.allowedSections.length === 0
          ? SITE_SECTIONS.map((s) => s.key as string)
          : m.allowedSections,    ])));
  };

  useEffect(() => {
    load();
  }, []);

  const toggle = (id: string, key: string) =>
    setPicked((p) => ({
      ...p,
      [id]: p[id].includes(key) ? p[id].filter((k) => k !== key) : [...p[id], key],
    }));

  const decide = async (id: string, status: 'APPROVED' | 'REJECTED') => {
    const res = await fetch('/api/admin/members/access', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: id, status, allowedSections: picked[id] }),
    });
    setMessage(res.ok ? 'Access updated.' : 'Could not update access.');
    if (res.ok) await load();
  };

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-950 p-3 space-y-3">
      <h3 className="text-sm font-bold text-white">
        Access ({rows.filter((r) => r.accessStatus === 'PENDING').length} waiting)
      </h3>
      {message && <p className="text-xs text-cyan-400">{message}</p>}
      <div className="max-h-96 space-y-3 overflow-y-auto">
        {rows.map((r) => (
          <div key={r.id} className="rounded-lg border border-slate-800 bg-slate-900 p-3 space-y-2">
            <div className="text-sm text-slate-100">
              {r.email} <span className="text-xs text-slate-500">{r.accessStatus ?? 'APPROVED'}</span>
            </div>
            {r.accessReason && <p className="text-xs text-slate-400">{r.accessReason}</p>}
                        <p className="text-xs text-slate-500">
              Asked for: {SITE_SECTIONS.filter((s) => r.requestedSections.includes(s.key)).map((s) => s.label).join(', ') || 'nothing recorded'}
            </p>
            <div className="flex flex-wrap gap-3">
              {SITE_SECTIONS.map((s) => (
                <label key={s.key} className="flex items-center gap-1.5 text-xs text-slate-300">
                  <input type="checkbox" checked={picked[r.id]?.includes(s.key) ?? false} onChange={() => toggle(r.id, s.key)} />
                  {s.label}
                </label>
              ))}
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => decide(r.id, 'APPROVED')} className="rounded-lg bg-cyan-500 px-3 py-1.5 text-xs font-bold text-slate-950">
                Approve / Save
              </button>
              <button type="button" onClick={() => decide(r.id, 'REJECTED')} className="rounded-lg border border-rose-500/30 px-3 py-1.5 text-xs font-bold text-rose-400">
                Reject
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}