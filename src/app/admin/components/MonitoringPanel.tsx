'use client';

import { useCallback, useEffect, useState } from 'react';

type Stats = {
  members: { total: number; onlineNow: number; active24h: number; newThisWeek: number };
  latestMembers: {
    id: string;
    name: string | null;
    email: string | null;
    role: string;
    clientNumber: number | null;
    createdAt: string;
    lastSeenAt: string | null;
  }[];
  visits: {
    last24h: { views: number; visitors: number };
    last30d: { views: number; visitors: number };
    last365d: { views: number; visitors: number };
  };
  topPages: { path: string; views: number }[];
  daily: { day: string; views: number }[];
  generatedAt: string;
};

function timeAgo(iso: string | null): string {
  if (!iso) return 'Never';
  const seconds = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (seconds < 60) return 'Just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)} min ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)} h ago`;
  return `${Math.floor(seconds / 86400)} d ago`;
}

function StatCard({
  label,
  value,
  sub,
}: {
  label: string;
  value: number | string;
  sub?: string;
}) {
  return (
    <div className="rounded-xl bg-slate-950 border border-slate-800 p-4">
      <div className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
        {label}
      </div>
      <div className="mt-1 text-2xl font-black text-white">{value}</div>
      {sub && <div className="mt-0.5 text-xs text-slate-500">{sub}</div>}
    </div>
  );
}

export default function MonitoringPanel() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/stats', { cache: 'no-store' });
      if (!res.ok) throw new Error('failed');
      setStats(await res.json());
      setError(false);
    } catch {
      setError(true);
    }
  }, []);

  useEffect(() => {
    load();
    const id = setInterval(load, 60 * 1000);
    return () => clearInterval(id);
  }, [load]);

  if (error && !stats) {
    return (
      <p className="text-center text-sm text-rose-400">
        Could not load the statistics. Please refresh the page.
      </p>
    );
  }

  if (!stats) {
    return <p className="text-center text-sm text-slate-500">Loading statistics...</p>;
  }

  const maxViews = Math.max(1, ...stats.daily.map((d) => d.views));

  return (
    <div className="space-y-6">
      <div>
        <h3 className="mb-3 text-xs font-bold uppercase tracking-widest text-cyan-400">
          Members
        </h3>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard label="Registered" value={stats.members.total} />
          <StatCard label="Online now" value={stats.members.onlineNow} sub="Active in last 5 min" />
          <StatCard label="Active today" value={stats.members.active24h} sub="Last 24 hours" />
          <StatCard label="New this week" value={stats.members.newThisWeek} sub="Last 7 days" />
        </div>
      </div>

      <div>
        <h3 className="mb-3 text-xs font-bold uppercase tracking-widest text-cyan-400">
          Visits
        </h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <StatCard
            label="Last 24 hours"
            value={stats.visits.last24h.views}
            sub={`${stats.visits.last24h.visitors} unique visitors`}
          />
          <StatCard
            label="Last 30 days"
            value={stats.visits.last30d.views}
            sub={`${stats.visits.last30d.visitors} unique visitors`}
          />
          <StatCard
            label="Last 365 days"
            value={stats.visits.last365d.views}
            sub={`${stats.visits.last365d.visitors} unique visitors`}
          />
        </div>
      </div>

      <div>
        <h3 className="mb-3 text-xs font-bold uppercase tracking-widest text-cyan-400">
          Page views, last 30 days
        </h3>
        <div className="rounded-xl bg-slate-950 border border-slate-800 p-4">
          <div className="flex h-32 items-end gap-1">
            {stats.daily.map((d) => (
              <div
                key={d.day}
                title={`${d.day}: ${d.views}`}
                className="flex-1 rounded-t bg-cyan-500/80"
                style={{ height: `${Math.max(2, (d.views / maxViews) * 100)}%` }}
              />
            ))}
          </div>
          <div className="mt-2 flex justify-between text-[10px] text-slate-500">
            <span>{stats.daily[0]?.day}</span>
            <span>{stats.daily[stats.daily.length - 1]?.day}</span>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div>
          <h3 className="mb-3 text-xs font-bold uppercase tracking-widest text-cyan-400">
            Top pages, last 30 days
          </h3>
          <div className="rounded-xl bg-slate-950 border border-slate-800 divide-y divide-slate-800">
            {stats.topPages.length === 0 && (
              <p className="p-4 text-xs text-slate-500">No visits recorded yet.</p>
            )}
            {stats.topPages.map((p) => (
              <div key={p.path} className="flex justify-between p-3 text-sm">
                <span className="truncate text-slate-300">{p.path}</span>
                <span className="ml-3 font-bold text-white">{p.views}</span>
              </div>
            ))}
          </div>
        </div>

        <div>
          <h3 className="mb-3 text-xs font-bold uppercase tracking-widest text-cyan-400">
            Latest members
          </h3>
          <div className="rounded-xl bg-slate-950 border border-slate-800 divide-y divide-slate-800">
            {stats.latestMembers.length === 0 && (
              <p className="p-4 text-xs text-slate-500">No members yet.</p>
            )}
            {stats.latestMembers.map((m) => (
              <div key={m.id} className="p-3 text-sm">
                <div className="flex justify-between gap-3">
                  <span className="truncate text-slate-200">{m.email ?? m.name ?? 'Unknown'}</span>
                  <span className="text-xs text-slate-500">
                    {m.clientNumber !== null ? `No. ${m.clientNumber}` : ''}
                  </span>
                </div>
                <div className="mt-0.5 text-xs text-slate-500">
                  {m.role} · Joined {new Date(m.createdAt).toLocaleDateString()} · Last seen{' '}
                  {timeAgo(m.lastSeenAt)}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <p className="text-center text-[10px] text-slate-600">
        Updates every minute. Admin visits are not counted.
      </p>
    </div>
  );
}