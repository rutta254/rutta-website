'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import VenetiaChatRoom from '@/components/VenetiaChatRoom';
import {
  DEFAULT_VENETIA_LISTINGS,
  VENETIA_STORAGE_KEY,
  type VenetiaListing,
} from '@/lib/venetiaCatalog';

const VENETIA_COLORS = ['#020617', '#1e1b4b', '#312e81'];
const CLOUD_NOTES_KEY = 'venetia_cloud_notes_v1';

type CloudPillarKey = 'overview' | 'storage' | 'automation' | 'optimization' | 'bim';

const CLOUD_PILLARS: Record<
  CloudPillarKey,
  {
    label: string;
    headline: string;
    summary: string;
    dailyLife: string;
    structuralUse: string;
    thesisSeed: string;
  }
> = {
  overview: {
    label: 'What Is Cloud',
    headline: 'On-Demand Compute, Storage & APIs',
    summary:
      'Renting elastic servers, databases, and automation pipelines over the network instead of relying solely on one local desktop.',
    dailyLife: 'Photo backups, streaming, collaborative docs, and mobile banking sync.',
    structuralUse: 'Centralized model handoffs, reproducible analysis runs, and team dashboards.',
    thesisSeed: 'Benchmarking local vs. cloud-triggered structural verification workflows.',
  },
  storage: {
    label: 'Cloud Storage',
    headline: 'Object Stores, Versioning & Metadata',
    summary:
      'Immutable buckets for heavy binaries paired with relational tables (like PostgreSQL) for searchable attributes.',
    dailyLife: 'Keeping years of phone videos accessible without filling internal flash.',
    structuralUse: 'Storing IFC/DXF snapshots, site inspection media, and revision hashes.',
    thesisSeed: 'Schema design for linking element GUIDs to cloud-archived calculation sheets.',
  },
  automation: {
    label: 'Automation',
    headline: 'Event-Driven Pipelines & Workers',
    summary:
      'Scripts and containers triggered by uploads, schedules, or pull requests to remove repetitive glue work.',
    dailyLife: 'Auto-receipt sorting, calendar reminders, and scheduled backups.',
    structuralUse: 'Auto-checking naming rules, exporting schedules, and flagging missing loads.',
    thesisSeed: 'Zero-touch QA gates on incoming architectural/MEP model drops.',
  },
  optimization: {
    label: 'Optimization',
    headline: 'Parallel Sweeps & Surrogate Models',
    summary:
      'Distributing multi-objective search (cost, embodied carbon, deflection, utilization) across cloud workers.',
    dailyLife: 'Route planners balancing travel time, tolls, and fuel.',
    structuralUse: 'Sizing beams/slabs/trusses under code constraints and trade-off Pareto fronts.',
    thesisSeed: 'Cloud-assisted multi-objective framing optimization for mid-rise RC/steel.',
  },
  bim: {
    label: 'Computational BIM',
    headline: 'Parametric Graphs to Cloud Services',
    summary:
      'Connecting geometry/rules (Grasshopper, Dynamo, Speckle/IFC parsers) to web APIs and persistent logs.',
    dailyLife: 'Smart home routines reacting to weather and occupancy sensors.',
    structuralUse: 'Live load-path feedback, BOQ diffs, and clash triage for multidisciplinary teams.',
    thesisSeed: 'Lightweight web review layer for computational structural rule outputs.',
  },
};

type CloudNote = {
  id: string;
  pillar: CloudPillarKey;
  text: string;
  savedAt: string;
};

export default function VenetiaCloudPage() {
  const [pillar, setPillar] = useState<CloudPillarKey>('overview');
  const [cloudListings, setCloudListings] = useState<VenetiaListing[]>(() =>
    DEFAULT_VENETIA_LISTINGS.filter((item) => item.category === 'cloud')
  );
  const [notes, setNotes] = useState<CloudNote[]>([]);
  const [noteInput, setNoteInput] = useState('');

  useEffect(() => {
    let cancelled = false;
    async function loadCloudListings() {
      try {
        const res = await fetch('/api/venetia/listings?category=cloud', { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          if (!cancelled && Array.isArray(data.listings) && data.listings.length > 0) {
            setCloudListings(data.listings);
            return;
          }
        }
      } catch {
        // Fallback below
      }
      try {
        const raw = window.localStorage.getItem(VENETIA_STORAGE_KEY);
        if (raw && !cancelled) {
          const parsed = JSON.parse(raw) as VenetiaListing[];
          const items = parsed.filter((x) => x.category === 'cloud');
          if (items.length > 0) setCloudListings(items);
        }
      } catch {
        // Keep defaults
      }
    }
    loadCloudListings();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(CLOUD_NOTES_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as CloudNote[];
        if (Array.isArray(parsed)) setNotes(parsed);
      }
    } catch {
      // Ignore
    }
  }, []);

  const active = useMemo(() => CLOUD_PILLARS[pillar], [pillar]);

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    const text = noteInput.trim();
    if (!text) return;
    const next: CloudNote[] = [
      {
        id: `cloud-note-${Date.now()}`,
        pillar,
        text,
        savedAt: new Date().toLocaleDateString(),
      },
      ...notes,
    ].slice(0, 40);
    setNotes(next);
    window.localStorage.setItem(CLOUD_NOTES_KEY, JSON.stringify(next));
    setNoteInput('');
  };

  return (
    <div
      className="min-h-screen flex flex-col text-slate-100 overflow-x-hidden"
      style={{ backgroundColor: VENETIA_COLORS[0] }}
    >
      <SiteHeader
        initials="VN"
        nameFirst="Venetia"
        nameSecond="Cloud"
        accent="amber"
        backHref="/mr-universe/venetia"
        backLabel="Venetia"
      />

      <main
        className="flex-1 px-4 sm:px-6 py-6 space-y-5"
        style={{
          background: `linear-gradient(to bottom, ${VENETIA_COLORS[0]}, ${VENETIA_COLORS[1]}, ${VENETIA_COLORS[2]})`,
        }}
      >
        <div className="max-w-6xl mx-auto space-y-5">
          {/* Compact Header + Pillar Toggles */}
          <section className="rounded-2xl bg-black/40 border border-white/15 p-5 space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-widest text-amber-300">
                  Structural Engineering &bull; Computational BIM &bull; Cloud Lab
                </p>
                <h1 className="text-2xl sm:text-3xl font-black text-white">
                  Venetia <span className="text-amber-400">Cloud</span>
                </h1>
              </div>
              <Link
                href="/admin/venetia"
                className="text-xs font-bold text-amber-300 hover:underline"
              >
                Edit Cloud Items in Admin &rarr;
              </Link>
            </div>

            <div className="flex flex-wrap gap-2" role="tablist" aria-label="Cloud pillars">
              {(Object.keys(CLOUD_PILLARS) as CloudPillarKey[]).map((key) => {
                const isSelected = key === pillar;
                return (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setPillar(key)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold border transition cursor-pointer ${
                      isSelected
                        ? 'bg-amber-400 text-slate-950 border-amber-300'
                        : 'bg-slate-950/70 text-white/85 border-white/15 hover:border-amber-400/50'
                    }`}
                  >
                    {CLOUD_PILLARS[key].label}
                  </button>
                );
              })}
            </div>

            {/* Active Pillar Card */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
              <div className="md:col-span-2 rounded-xl bg-slate-950/70 border border-white/10 p-4 space-y-2">
                <h2 className="text-base font-black text-white">{active.headline}</h2>
                <p className="text-xs text-white/80 leading-relaxed">{active.summary}</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-xs">
                  <div className="rounded-lg bg-black/35 p-2.5 border border-white/10">
                    <span className="font-bold text-amber-300 block">Daily Life</span>
                    <span className="text-white/75">{active.dailyLife}</span>
                  </div>
                  <div className="rounded-lg bg-black/35 p-2.5 border border-white/10">
                    <span className="font-bold text-amber-300 block">Structural &amp; BIM</span>
                    <span className="text-white/75">{active.structuralUse}</span>
                  </div>
                </div>
              </div>

              <div className="rounded-xl bg-amber-400/10 border border-amber-400/30 p-4 flex flex-col justify-between gap-2">
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
                    MSc Research Angle
                  </p>
                  <p className="text-xs text-white/90 mt-1 leading-relaxed">{active.thesisSeed}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setNoteInput(active.thesisSeed)}
                  className="self-start px-3 py-1.5 rounded-lg bg-amber-400 text-slate-950 text-[11px] font-extrabold cursor-pointer"
                >
                  Copy to Notes
                </button>
              </div>
            </div>
          </section>

          {/* Compact Offerings (if any added in admin) + Study Notes + Inquiry Chat */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-6 space-y-4">
              <div className="rounded-2xl bg-black/35 border border-white/15 p-4 space-y-3">
                <h2 className="text-sm font-black text-white">Cloud Learning &amp; Thesis Notes</h2>
                <form onSubmit={handleAddNote} className="flex gap-2">
                  <input
                    value={noteInput}
                    onChange={(e) => setNoteInput(e.target.value)}
                    placeholder={`Log a ${active.label.toLowerCase()} note...`}
                    className="flex-1 rounded-xl bg-slate-950/80 border border-white/15 px-3 py-2 text-xs text-white"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-amber-400 text-slate-950 text-xs font-extrabold cursor-pointer"
                  >
                    Save
                  </button>
                </form>
                <div className="max-h-56 overflow-y-auto space-y-2 pr-1">
                  {notes.length === 0 ? (
                    <p className="text-xs text-white/55">
                      No notes yet—save concepts, formulas, or thesis questions as you learn.
                    </p>
                  ) : (
                    notes.map((n) => (
                      <div
                        key={n.id}
                        className="rounded-xl bg-slate-950/70 border border-white/10 p-3 text-xs"
                      >
                        <div className="flex items-center justify-between text-[10px] text-amber-300 font-bold">
                          <span>{CLOUD_PILLARS[n.pillar].label}</span>
                          <span className="text-white/50">{n.savedAt}</span>
                        </div>
                        <p className="text-white/85 mt-1">{n.text}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {cloudListings.length > 0 && (
                <div className="rounded-2xl bg-black/35 border border-white/15 p-4 space-y-2.5">
                  <h2 className="text-sm font-black text-white">Published Cloud Modules</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {cloudListings.slice(0, 6).map((item) => (
                      <Link
                        key={item.id}
                        href={`/mr-universe/venetia/cloud/${item.slug}`}
                        className="rounded-xl bg-slate-950/70 border border-white/10 hover:border-amber-400 p-3 transition"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-black text-white truncate">
                            {item.logo} {item.name}
                          </span>
                          <span className="text-[11px] font-bold text-amber-300 shrink-0">
                            KES {item.priceKes.toLocaleString()}
                          </span>
                        </div>
                        <p className="text-[11px] text-white/65 truncate mt-1">{item.shortDesc}</p>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="lg:col-span-6">
              <VenetiaChatRoom listingSlug="cloud-eng-lab" listingName="Venetia Cloud Lab" />
            </div>
          </section>
        </div>
      </main>

      <SiteFooter name="Venetia Cloud" background={VENETIA_COLORS[2]} />
    </div>
  );
}
