'use client';

import { useState, type FormEvent } from 'react';

interface ChatMessage {
  id: string;
  sender: 'client' | 'engineer' | 'ai';
  author: string;
  text: string;
  time: string;
}

const CHANNELS = [
  {
    label: 'Email',
    value: 'advisory@hayastructures.com',
    href: 'mailto:advisory@hayastructures.com?subject=Haya%20Structures%20Consultancy%20Inquiry',
    hint: 'Formal briefs, drawings & BOQs',
  },
  {
    label: 'Phone / WhatsApp',
    value: '+254 700 000 000',
    href: 'tel:+254700000000',
    hint: 'Site coordination & urgent calls',
  },
  {
    label: 'LinkedIn',
    value: 'linkedin.com/in/haya-structures',
    href: 'https://www.linkedin.com',
    hint: 'Professional profile & direct DM',
  },
  {
    label: 'TikTok',
    value: '@hayastructures',
    href: 'https://www.tiktok.com',
    hint: 'Field notes, detailing clips & DMs',
  },
] as const;

const SERVICES = [
  {
    title: 'Direct Engineering Review',
    code: 'Category 3 / Peer Check',
    detail: 'Independent verification of calculations, load paths, stability, and code compliance (ACI 318, Eurocode 2/3, BS 8110/5950, AISC 360).',
  },
  {
    title: 'Site Inspection & Condition Audits',
    code: 'Field Advisory',
    detail: 'Setting-out checks, rebar/cover verification, crack mapping, formwork readiness, and remedial recommendations.',
  },
  {
    title: 'Structural Calculations & Analysis',
    code: 'Verification',
    detail: 'Linear elastic frame and truss checks, retaining/basement wall envelopes, foundation bearing, and serviceability audits.',
  },
  {
    title: 'Design & Detailing Schedules',
    code: 'GFC / Tender',
    detail: 'Section sizing, reinforcement layouts, bar schedules, steel member selection, and constructability reviews.',
  },
  {
    title: 'Value Engineering & Redesign',
    code: 'Cost & Carbon',
    detail: 'Optimizing slab depths, grid spans, concrete grades, and steel tonnage without compromising safety factors.',
  },
  {
    title: 'Authority & Client Briefings',
    code: 'Submissions',
    detail: 'Technical memos, responses to reviewer comments, temporary works notes, and contractor method-statement reviews.',
  },
] as const;

const STARTER_PROMPTS = [
  'Check slab thickness & cover for a 6.5 m EC2 span',
  'Compare Pratt vs. Warren truss for an 18 m roof',
  'Key checks for a 3.5 m propped basement wall',
];

function nowLabel() {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function ConsultancySection1() {
  const [copied, setCopied] = useState<string | null>(null);

  // Client-to-engineer chat state
  const [clientName, setClientName] = useState('');
  const [clientContact, setClientContact] = useState('');
  const [projectScope, setProjectScope] = useState('Direct Engineering Review');
  const [clientDraft, setClientDraft] = useState('');
  const [clientStatus, setClientStatus] = useState('');
  const [clientThread, setClientThread] = useState<ChatMessage[]>([
    {
      id: 'welcome-client',
      sender: 'engineer',
      author: 'Haya Structures Desk',
      text: 'Share your project location, design code, span/height, and what you need reviewed or inspected.',
      time: 'Desk',
    },
  ]);

  // Haya Structures AI assistant state
  const [aiDraft, setAiDraft] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');
  const [aiThread, setAiThread] = useState<ChatMessage[]>([
    {
      id: 'welcome-ai',
      sender: 'ai',
      author: 'Haya AI Assistant',
      text: 'Ask for preliminary sizing rules, code clauses, load-path sanity checks, or how to set up a tool in the Analysis/Design tabs. Always verify final designs under a licensed engineer.',
      time: 'Ready',
    },
  ]);

  const copyValue = async (label: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(label);
      setTimeout(() => setCopied((prev) => (prev === label ? null : prev)), 1800);
    } catch {
      setCopied(null);
    }
  };

  const sendClientMessage = async (e: FormEvent) => {
    e.preventDefault();
    const text = clientDraft.trim();
    if (!text) return;

    const msg: ChatMessage = {
      id: `c-${Date.now()}`,
      sender: 'client',
      author: clientName.trim() || 'Client',
      text,
      time: nowLabel(),
    };
    setClientThread((prev) => [...prev, msg]);
    setClientDraft('');
    setClientStatus('Sending inquiry...');

    try {
      const res = await fetch('/api/consultancy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: clientName.trim(),
          contact: clientContact.trim(),
          scope: projectScope,
          message: text,
        }),
      });
      if (!res.ok) throw new Error('Route not configured');
      setClientStatus('Logged with Haya Structures advisory desk.');
    } catch {
      setClientStatus('Saved in this session. Connect /api/consultancy (email/DB) for persistent delivery.');
    }
  };

  const askAi = async (promptText?: string) => {
    const question = (promptText ?? aiDraft).trim();
    if (!question || aiLoading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: 'client',
      author: 'You',
      text: question,
      time: nowLabel(),
    };
    const nextHistory = [...aiThread, userMsg];
    setAiThread(nextHistory);
    if (!promptText) setAiDraft('');
    setAiError('');
    setAiLoading(true);

    try {
      const res = await fetch('/api/structural-assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextHistory.slice(-8).map((m) => ({
            role: m.sender === 'client' ? 'user' : 'assistant',
            content: m.text,
          })),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.reply) {
        throw new Error(data.error || 'Connect /api/structural-assistant with your Gemini API key.');
      }
      setAiThread((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          sender: 'ai',
          author: 'Haya AI Assistant',
          text: String(data.reply),
          time: nowLabel(),
        },
      ]);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unable to reach AI assistant.');
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <section className="mx-auto max-w-6xl space-y-8">
      {/* Advisory Desk Header */}
      <div className="rounded-3xl border border-slate-800 bg-slate-900/70 p-6 sm:p-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="space-y-2">
            <span className="inline-flex rounded-full border border-sky-500/40 bg-sky-500/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-sky-400">
              Engineering Consultancy Advisory Desk
            </span>
            <h2 className="text-2xl font-black tracking-tight text-white sm:text-3xl">
              Haya Structures Advisory &amp; Review
            </h2>
            <p className="max-w-2xl text-sm leading-relaxed text-slate-400">
              Direct civil and structural engineering consultancy—independent design reviews, site inspections,
              structural calculations, detailing schedules, and client-ready technical guidance.
            </p>
          </div>
          <a
            href="#consultancy-chat"
            className="inline-flex items-center justify-center rounded-full bg-sky-500 px-5 py-2.5 text-sm font-bold text-slate-950 transition-colors hover:bg-sky-400"
          >
            Start Client Chat
          </a>
        </div>

        {/* Contact & Social Channels */}
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {CHANNELS.map((ch) => (
            <div
              key={ch.label}
              className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-950/90 p-4"
            >
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-sky-400">{ch.label}</div>
                <a
                  href={ch.href}
                  target={ch.href.startsWith('http') ? '_blank' : undefined}
                  rel={ch.href.startsWith('http') ? 'noreferrer' : undefined}
                  className="mt-1.5 block break-all text-sm font-bold text-white hover:text-sky-300"
                >
                  {ch.value}
                </a>
                <p className="mt-1 text-xs text-slate-500">{ch.hint}</p>
              </div>
              <div className="mt-4 flex items-center gap-2">
                <a
                  href={ch.href}
                  target={ch.href.startsWith('http') ? '_blank' : undefined}
                  rel={ch.href.startsWith('http') ? 'noreferrer' : undefined}
                  className="rounded-full border border-slate-700 px-3 py-1 text-xs font-semibold text-slate-200 hover:border-sky-400 hover:text-sky-300"
                >
                  Open
                </a>
                <button
                  type="button"
                  onClick={() => copyValue(ch.label, ch.value)}
                  className="rounded-full px-3 py-1 text-xs text-slate-400 hover:bg-slate-800 hover:text-white"
                >
                  {copied === ch.label ? 'Copied' : 'Copy'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Services Offered */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-extrabold text-white">Services Offered Under Haya Structures</h3>
          <span className="text-xs text-slate-400">Civil &amp; Structural Scope</span>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {SERVICES.map((svc) => (
            <div key={svc.title} className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
              <div className="text-xs font-semibold text-emerald-400">{svc.code}</div>
              <h4 className="mt-1 text-base font-bold text-white">{svc.title}</h4>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">{svc.detail}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Client Chat + Haya Structures AI Assistant */}
      <div id="consultancy-chat" className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Direct Client Chat / Inquiry Desk */}
        <div className="flex flex-col rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
          <div className="border-b border-slate-800 pb-3">
            <h3 className="text-base font-extrabold text-white">Client Chat &amp; Brief Desk</h3>
            <p className="text-xs text-slate-400">
              Send a message directly to the advisory desk, or jump to LinkedIn / TikTok for quick DMs.
            </p>
          </div>

          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
            <input
              type="text"
              placeholder="Your name"
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              className="rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-slate-100 focus:border-sky-400 focus:outline-none"
            />
            <input
              type="text"
              placeholder="Email or phone"
              value={clientContact}
              onChange={(e) => setClientContact(e.target.value)}
              className="rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-slate-100 focus:border-sky-400 focus:outline-none"
            />
            <select
              value={projectScope}
              onChange={(e) => setProjectScope(e.target.value)}
              className="rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-slate-100 focus:border-sky-400 focus:outline-none"
            >
              <option>Direct Engineering Review</option>
              <option>Site Inspection</option>
              <option>Structural Calculation</option>
              <option>Design &amp; Detailing</option>
            </select>
          </div>

          <div className="mt-4 flex-1 space-y-2.5 overflow-y-auto rounded-xl border border-slate-800/80 bg-slate-950 p-3 max-h-72">
            {clientThread.map((m) => (
              <div
                key={m.id}
                className={`rounded-xl px-3.5 py-2.5 text-sm ${
                  m.sender === 'client'
                    ? 'ml-8 bg-sky-500/15 text-sky-100 border border-sky-500/30'
                    : 'mr-8 bg-slate-900 text-slate-200 border border-slate-800'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span className="font-semibold">{m.author}</span>
                  <span>{m.time}</span>
                </div>
                <p className="mt-1 whitespace-pre-wrap">{m.text}</p>
              </div>
            ))}
          </div>

          <form onSubmit={sendClientMessage} className="mt-3 flex gap-2">
            <input
              type="text"
              placeholder="Describe span, loads, site issue, or review request..."
              value={clientDraft}
              onChange={(e) => setClientDraft(e.target.value)}
              className="flex-1 rounded-full border border-slate-800 bg-slate-950 px-4 py-2.5 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-full bg-sky-500 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-sky-400"
            >
              Send
            </button>
          </form>
          {clientStatus && <p className="mt-2 text-xs text-slate-400">{clientStatus}</p>}
        </div>

        {/* Haya Structures AI Assistant */}
        <div className="flex flex-col rounded-2xl border border-amber-900/40 bg-slate-900/80 p-5">
          <div className="border-b border-slate-800 pb-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-white">Haya AI Structural Assistant</h3>
              <span className="rounded-full bg-amber-400/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300">
                Design &amp; Analysis Copilot
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Hooked to <code className="text-slate-300">/api/structural-assistant</code>. Preliminary guidance only.
            </p>
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5">
            {STARTER_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => askAi(prompt)}
                disabled={aiLoading}
                className="rounded-full border border-slate-800 bg-slate-950 px-3 py-1 text-[11px] text-slate-300 hover:border-amber-400 hover:text-amber-200 disabled:opacity-40"
              >
                {prompt}
              </button>
            ))}
          </div>

          <div className="mt-3 flex-1 space-y-2.5 overflow-y-auto rounded-xl border border-slate-800/80 bg-slate-950 p-3 max-h-72">
            {aiThread.map((m) => (
              <div
                key={m.id}
                className={`rounded-xl px-3.5 py-2.5 text-sm ${
                  m.sender === 'client'
                    ? 'ml-8 bg-amber-400/15 text-amber-100 border border-amber-400/30'
                    : 'mr-8 bg-slate-900 text-slate-200 border border-slate-800'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span className="font-semibold">{m.author}</span>
                  <span>{m.time}</span>
                </div>
                <p className="mt-1 whitespace-pre-wrap">{m.text}</p>
              </div>
            ))}
            {aiLoading && <p className="text-xs text-amber-300">Reviewing structural query...</p>}
            {aiError && <p role="alert" className="text-xs text-red-400">{aiError}</p>}
          </div>

          <div className="mt-3 flex gap-2">
            <input
              type="text"
              placeholder="Ask about codes, slenderness, cover, load paths..."
              value={aiDraft}
              onChange={(e) => setAiDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  askAi();
                }
              }}
              className="flex-1 rounded-full border border-slate-800 bg-slate-950 px-4 py-2.5 text-sm text-slate-100 focus:border-amber-400 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => askAi()}
              disabled={aiLoading}
              className="rounded-full bg-amber-400 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-300 disabled:opacity-50"
            >
              Ask
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
