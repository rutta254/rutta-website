'use client';

import { useState } from 'react';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';

type ToggleItem = {
  id: string;
  label: string;
  badge: string;
  description: string;
  options: { name: string; detail: string; term: string }[];
};

const VENESIA_COLORS = ['#020617', '#1e1b4b', '#312e81'];

const TOGGLES: ToggleItem[] = [
  {
    id: 'premium-apps',
    label: 'Premium Apps',
    badge: 'Toggle 1',
    description: 'Curated productivity, media, and utility app packages ready for deployment.',
    options: [
      { name: 'Creator Suite Pro', detail: 'Desktop & mobile editing toolkit', term: 'License pack' },
      { name: 'Utilities Bundle', detail: 'File sync, archive, and capture tools', term: 'Per device' },
      { name: 'Telegram Companion', detail: 'Bot & channel delivery helpers', term: 'Workspace' },
    ],
  },
  {
    id: 'premium-accounts',
    label: 'Premium Accounts',
    badge: 'Toggle 2',
    description: 'Streaming, audio, and caller-ID seat allocations with controlled login/access notes.',
    options: [
      { name: 'Netflix', detail: 'Profile/screen slot allocation & access instructions', term: 'Monthly cycle' },
      { name: 'Spotify', detail: 'Family/duo member invite or seat access', term: 'Monthly cycle' },
      { name: 'Truecaller Gold', detail: 'Caller ID & spam-protection tier allocation', term: 'Term pass' },
    ],
  },
  {
    id: 'documents',
    label: 'Documents',
    badge: 'Toggle 3',
    description: 'Structured templates, research packs, SOPs, and downloadable reference files.',
    options: [
      { name: 'Research & Brief Kits', detail: 'Outlines, checklists, and formatting sheets', term: 'Instant file' },
      { name: 'Ops & Cloud SOPs', detail: 'Runbooks, checklists, and architecture notes', term: 'Bundle' },
      { name: 'Client Handover Docs', detail: 'Proposals, invoices, and delivery logs', term: 'Editable pack' },
    ],
  },
  {
    id: 'writing-tools',
    label: 'Writing Tools',
    badge: 'Toggle 4',
    description: 'Online writing workspaces, grammar/style suites, and editorial accounts.',
    options: [
      { name: 'Editorial Workspace', detail: 'Drafting, revision, and export environment', term: 'Seat pass' },
      { name: 'Citation & Research Pass', detail: 'Reference management and formatting tools', term: 'Term pass' },
      { name: 'Copy & Brief Suite', detail: 'Structured templates for client deliverables', term: 'Workspace' },
    ],
  },
  {
    id: 'forex',
    label: 'Forex',
    badge: 'Toggle 5',
    description: 'Market watchlists, session trackers, and Telegram/Discord alert routing.',
    options: [
      { name: 'FX Pair Watchlist', detail: 'Majors, metals, and session open markers', term: 'Live feed' },
      { name: 'Alert Webhooks', detail: 'Route signals to Telegram or Discord channels', term: 'Channel hook' },
      { name: 'Journal Templates', detail: 'Risk, entry, and review spreadsheets', term: 'Pack' },
    ],
  },
  {
    id: 'cloud',
    label: 'Cloud',
    badge: 'Toggle 6',
    description: 'Your core cloud engineering space for storage, pipelines, and future checkout hooks.',
    options: [
      { name: 'Object & Media Storage', detail: 'Direct bucket routing & masked stream endpoints', term: 'Infrastructure' },
      { name: 'Bot & Link Bridges', detail: 'Telegram-to-Venesia deep-link attribution', term: 'Automation' },
      { name: 'Vault & Checkout Queue', detail: 'Payment rails pending integration (M-Pesa, Card, Bank, K-Bill, Binance)', term: 'Upcoming' },
    ],
  },
];

export default function VenesiaCloudPage() {
  const [openId, setOpenId] = useState<string>('premium-accounts');
  const [selectedOption, setSelectedOption] = useState<string>('Netflix');

  const activeToggle = TOGGLES.find((t) => t.id === openId) ?? TOGGLES[0];

  return (
    <div
      className="min-h-screen flex flex-col text-slate-100 overflow-x-hidden"
      style={{ backgroundColor: VENESIA_COLORS[0] }}
    >
      <SiteHeader
        initials="VC"
        nameFirst="Venesia"
        nameSecond="Cloud"
        accent="amber"
        backHref="/mr-universe"
        backLabel="Mr. Universe"
      />

      <main
        className="flex-1 flex flex-col items-center justify-center px-4 sm:px-8 py-12"
        style={{
          background: `linear-gradient(to bottom, ${VENESIA_COLORS[0]}, ${VENESIA_COLORS[1]}, ${VENESIA_COLORS[2]})`,
        }}
      >
        <div className="w-full max-w-4xl mx-auto flex flex-col items-center text-center space-y-9 page-in">
          <div className="space-y-2.5">
            <h1 className="text-4xl sm:text-6xl font-black tracking-tight text-white">
              Venesia <span className="text-amber-400">Cloud</span>
            </h1>
            <p className="text-sm sm:text-base text-white/75 max-w-xl mx-auto">
              Select a toggle below to inspect available items and workspace modules.
            </p>
          </div>

          <div className="w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {TOGGLES.map((toggle) => {
              const isOpen = toggle.id === openId;
              return (
                <button
                  key={toggle.id}
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => {
                    setOpenId(toggle.id);
                    setSelectedOption(toggle.options[0]?.name ?? '');
                  }}
                  className={`rounded-2xl border p-5 flex flex-col items-center text-center gap-1.5 transition cursor-pointer ${
                    isOpen
                      ? 'bg-amber-400/15 border-amber-400 text-white shadow-lg shadow-amber-500/10'
                      : 'bg-black/30 border-white/15 text-slate-200 hover:border-amber-400/60'
                  }`}
                >
                  <span className="text-[10px] font-extrabold uppercase tracking-widest text-amber-300">
                    {toggle.badge}
                  </span>
                  <span className="text-base font-black text-white">{toggle.label}</span>
                  <span className="text-[11px] text-white/65">
                    {isOpen ? 'Expanded' : 'Click to expand'}
                  </span>
                </button>
              );
            })}
          </div>

          <section className="w-full max-w-3xl rounded-2xl bg-slate-950/75 border border-amber-400/35 p-6 sm:p-8 flex flex-col items-center text-center space-y-5">
            <div className="space-y-1.5">
              <span className="text-[11px] font-extrabold uppercase tracking-widest text-amber-300">
                {activeToggle.badge}
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-white">
                {activeToggle.label}
              </h2>
              <p className="text-xs sm:text-sm text-white/75 max-w-lg mx-auto">
                {activeToggle.description}
              </p>
            </div>

            <div className="w-full grid grid-cols-1 sm:grid-cols-3 gap-3">
              {activeToggle.options.map((opt) => {
                const picked = selectedOption === opt.name;
                return (
                  <button
                    key={opt.name}
                    type="button"
                    onClick={() => setSelectedOption(opt.name)}
                    className={`rounded-xl border p-4 flex flex-col items-center text-center gap-1.5 transition cursor-pointer ${
                      picked
                        ? 'bg-amber-400 text-slate-950 border-amber-300'
                        : 'bg-black/35 border-white/10 text-white hover:border-amber-400/60'
                    }`}
                  >
                    <span className="text-sm font-black">{opt.name}</span>
                    <span
                      className={`text-[11px] leading-snug ${
                        picked ? 'text-slate-900' : 'text-white/70'
                      }`}
                    >
                      {opt.detail}
                    </span>
                    <span
                      className={`text-[10px] font-bold uppercase tracking-wider mt-1 ${
                        picked ? 'text-slate-950' : 'text-amber-300'
                      }`}
                    >
                      {opt.term}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="rounded-xl bg-black/35 border border-white/10 px-4 py-2.5 text-xs text-amber-100">
              Selected: <span className="font-bold">{selectedOption || activeToggle.label}</span> — checkout integration is queued for the next step.
            </div>
          </section>
        </div>
      </main>

      <SiteFooter name="Venesia Cloud" background={VENESIA_COLORS[2]} />
    </div>
  );
}