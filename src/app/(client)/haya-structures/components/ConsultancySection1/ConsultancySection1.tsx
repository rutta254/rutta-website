'use client';

import { useState, type FormEvent } from 'react';

interface ChatMessage {
  id: string;
  sender: 'client' | 'engineer' | 'ai';
  author: string;
  text: string;
  time: string;
}

interface ActionLink {
  label: string;
  href: string;
  copyValue: string;
  external?: boolean;
}

interface ContactToggle {
  id: 'email' | 'phone' | 'whatsapp' | 'linkedin' | 'tiktok';
  label: string;
  summary: string;
  actions: ActionLink[];
}

const CONTACTS: ContactToggle[] = [
  {
    id: 'email',
    label: 'Email',
    summary: 'advisory@hayastructures.com',
    actions: [
      {
        label: 'Open Mail App',
        href: 'mailto:advisory@hayastructures.com?subject=Haya%20Structures%20Consultancy%20Inquiry',
        copyValue: 'advisory@hayastructures.com',
      },
    ],
  },
  {
    id: 'phone',
    label: 'Phone',
    summary: '+254743987087 / +254735547721',
    actions: [
      { label: 'Call +254743987087', href: 'tel:+254743987087', copyValue: '+254743987087' },
      { label: 'Call +254735547721', href: 'tel:+254735547721', copyValue: '+254735547721' },
    ],
  },
  {
    id: 'whatsapp',
    label: 'WhatsApp',
    summary: 'Let’s chat on WhatsApp',
    actions: [
      { label: 'Chat · r.u.t.t.a', href: 'https://wa.me/r.u.t.t.a', copyValue: 'https://wa.me/r.u.t.t.a', external: true },
      {
        label: 'Chat · haya.structures',
        href: 'https://wa.me/haya.structures?s=t',
        copyValue: 'https://wa.me/haya.structures?s=t',
        external: true,
      },
    ],
  },
  {
    id: 'linkedin',
    label: 'LinkedIn',
    summary: 'Haya Structures LLC',
    actions: [
      {
        label: 'Open LinkedIn',
        href: 'https://www.linkedin.com/company/haya-structures-llc/',
        copyValue: 'https://www.linkedin.com/company/haya-structures-llc/',
        external: true,
      },
    ],
  },
  {
    id: 'tiktok',
    label: 'TikTok',
    summary: '@haya.structures',
    actions: [
      {
        label: 'Open TikTok',
        href: 'https://www.tiktok.com/@haya.structures',
        copyValue: 'https://www.tiktok.com/@haya.structures',
        external: true,
      },
    ],
  },
];

const SERVICES = [
  {
    title: 'Direct Engineering Review',
    code: 'Peer & Category 3 Check',
    detail: 'Independent verification of calculations, load paths, stability, and ACI 318, Eurocode 2/3, BS 8110/5950, and AISC 360 compliance.',
  },
  {
    title: 'Site Inspection & Condition Audits',
    code: 'Field Advisory',
    detail: 'Setting-out checks, cover and bar-spacing verification, crack mapping, formwork readiness, and remedial guidance.',
  },
  {
    title: 'Structural Calculations & Analysis',
    code: 'Verification',
    detail: 'Frame and truss checks, retaining/basement wall envelopes, foundation bearing, and serviceability audits.',
  },
  {
    title: 'Design & Detailing Schedules',
    code: 'GFC / Tender',
    detail: 'Section sizing, reinforcement layouts, bar schedules, steel member selection, and constructability reviews.',
  },
  {
    title: 'Value Engineering & Redesign',
    code: 'Cost & Carbon',
    detail: 'Optimizing slab depths, grid spans, concrete grades, and steel tonnage without sacrificing safety margins.',
  },
  {
    title: 'Authority & Client Briefings',
    code: 'Submissions',
    detail: 'Technical memos, responses to reviewer comments, temporary works notes, and method-statement reviews.',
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
  const [openChannel, setOpenChannel] = useState<ContactToggle['id'] | null>('email');
  const [copied, setCopied] = useState<string | null>(null);

  // Section 3: Client Chat & Brief Desk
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

  // Section 4: Haya AI Structural Assistant
  const [aiDraft, setAiDraft] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');
  const [aiThread, setAiThread] = useState<ChatMessage[]>([
    {
      id: 'welcome-ai',
      sender: 'ai',
      author: 'Haya AI Assistant',
      text: 'Ask for preliminary sizing rules, code clauses, load-path sanity checks, or tool setup help. Final designs always require verification by a licensed structural engineer.',
      time: 'Ready',
    },
  ]);

  const activeContact = CONTACTS.find((c) => c.id === openChannel) ?? null;

  const copyValue = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(value);
      setTimeout(() => setCopied((prev) => (prev === value ? null : prev)), 1800);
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
      setClientStatus('Saved in this session. Connect /api/consultancy for persistent delivery.');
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
    <div className="mx-auto flex w-full max-w-4xl flex-col items-center space-y-10">
      {/* 1. Advisory Desk & Slim Live Contact Toggles */}
      <section className="w-full rounded-3xl border border-slate-800 bg-slate-900/70 px-6 py-8 text-center">
        <span className="inline-flex rounded-full border border-sky-500/40 bg-sky-500/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-sky-400">
          Engineering Consultancy Advisory Desk
        </span>
        <h2 className="mt-3 text-2xl font-black tracking-tight text-white sm:text-3xl">
          Haya Structures Advisory &amp; Review
        </h2>
        <p className="mx-auto mt-2 max-w-2xl text-sm leading-relaxed text-slate-400">
          Toggle any channel below to launch the responsible app or copy the contact details.
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          {CONTACTS.map((ch) => {
            const isOpen = openChannel === ch.id;
            return (
              <button
                key={ch.id}
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenChannel((prev) => (prev === ch.id ? null : ch.id))}
                className={`rounded-full border px-4 py-1.5 text-xs font-semibold transition-all duration-200 ${
                  isOpen
                    ? 'border-sky-500 bg-sky-500 text-slate-950 shadow-lg shadow-sky-500/25'
                    : 'border-slate-800 bg-slate-950 text-slate-300 hover:border-sky-400 hover:text-white'
                }`}
              >
                {ch.label}
              </button>
            );
          })}
        </div>

        {activeContact && (
          <div className="mx-auto mt-4 flex max-w-2xl flex-wrap items-center justify-center gap-2.5 rounded-2xl border border-slate-800 bg-slate-950/90 px-4 py-3 text-xs">
            <span className="font-semibold text-sky-400">{activeContact.label}:</span>
            <span className="text-slate-200">{activeContact.summary}</span>
            {activeContact.actions.map((act) => (
              <a
                key={act.href}
                href={act.href}
                target={act.external ? '_blank' : undefined}
                rel={act.external ? 'noreferrer' : undefined}
                className="rounded-full bg-sky-500 px-3.5 py-1 font-bold text-slate-950 transition-colors hover:bg-sky-400"
              >
                {act.label}
              </a>
            ))}
            <button
              type="button"
              onClick={() => copyValue(activeContact.actions[0].copyValue)}
              className="rounded-full border border-slate-700 px-3 py-1 font-semibold text-slate-300 hover:border-sky-400 hover:text-white"
            >
              {copied === activeContact.actions[0].copyValue ? 'Copied' : 'Copy'}
            </button>
          </div>
        )}
      </section>

      {/* 2. Services Offered Under Haya Structures */}
      <section className="w-full space-y-5 text-center">
        <div className="space-y-1">
          <h3 className="text-xl font-extrabold text-white">Services Offered Under Haya Structures</h3>
          <p className="text-xs text-slate-400">Civil &amp; structural engineering scope</p>
        </div>
        <div className="grid grid-cols-1 gap-4 text-left sm:grid-cols-2 lg:grid-cols-3">
          {SERVICES.map((svc) => (
            <div
              key={svc.title}
              className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 transition-colors hover:border-sky-500/40"
            >
              <div className="text-xs font-semibold text-sky-400">{svc.code}</div>
              <h4 className="mt-1 text-base font-bold text-white">{svc.title}</h4>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">{svc.detail}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Client Chat & Brief Desk */}
      <section className="w-full rounded-3xl border border-slate-800 bg-slate-900/70 p-6 sm:p-7">
        <div className="text-center">
          <h3 className="text-lg font-extrabold text-white">Client Chat &amp; Brief Desk</h3>
          <p className="mt-1 text-xs text-slate-400">
            Send a project brief directly to the advisory desk.
          </p>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <input
            type="text"
            placeholder="Your name"
            value={clientName}
            onChange={(e) => setClientName(e.target.value)}
            className="rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2 text-xs text-slate-100 focus:border-sky-400 focus:outline-none"
          />
          <input
            type="text"
            placeholder="Email or phone"
            value={clientContact}
            onChange={(e) => setClientContact(e.target.value)}
            className="rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2 text-xs text-slate-100 focus:border-sky-400 focus:outline-none"
          />
          <select
            value={projectScope}
            onChange={(e) => setProjectScope(e.target.value)}
            className="rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2 text-xs text-slate-100 focus:border-sky-400 focus:outline-none"
          >
            <option>Direct Engineering Review</option>
            <option>Site Inspection</option>
            <option>Structural Calculation</option>
            <option>Design &amp; Detailing</option>
          </select>
        </div>

        <div className="mt-4 max-h-72 space-y-2.5 overflow-y-auto rounded-2xl border border-slate-800 bg-slate-950 p-4">
          {clientThread.map((m) => (
            <div
              key={m.id}
              className={`rounded-xl px-3.5 py-2.5 text-sm ${
                m.sender === 'client'
                  ? 'ml-auto max-w-[85%] border border-sky-500/30 bg-sky-500/15 text-sky-100'
                  : 'mr-auto max-w-[85%] border border-slate-800 bg-slate-900 text-slate-200'
              }`}
            >
              <div className="flex items-center justify-between gap-4 text-[11px] text-slate-400">
                <span className="font-semibold">{m.author}</span>
                <span>{m.time}</span>
              </div>
              <p className="mt-1 whitespace-pre-wrap">{m.text}</p>
            </div>
          ))}
        </div>

        <form onSubmit={sendClientMessage} className="mt-4 flex gap-2">
          <input
            type="text"
            placeholder="Describe span, loads, site issue, or review request..."
            value={clientDraft}
            onChange={(e) => setClientDraft(e.target.value)}
            className="flex-1 rounded-full border border-slate-800 bg-slate-950 px-4 py-2.5 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
          />
          <button
            type="submit"
            className="rounded-full bg-sky-500 px-6 py-2.5 text-sm font-bold text-slate-950 transition-colors hover:bg-sky-400"
          >
            Send
          </button>
        </form>
        {clientStatus && <p className="mt-2 text-center text-xs text-slate-400">{clientStatus}</p>}
      </section>

      {/* 4. Haya AI Structural Assistant */}
      <section className="w-full rounded-3xl border border-slate-800 bg-slate-900/70 p-6 sm:p-7">
        <div className="text-center">
          <span className="inline-flex rounded-full border border-sky-500/30 bg-sky-500/10 px-3 py-0.5 text-[11px] font-semibold text-sky-300">
            Design &amp; Analysis Copilot
          </span>
          <h3 className="mt-2 text-lg font-extrabold text-white">Haya AI Structural Assistant</h3>
          <p className="mt-1 text-xs text-slate-400">
            Connected to <code className="text-slate-300">/api/structural-assistant</code>. Preliminary guidance only.
          </p>
        </div>

        <div className="mt-4 flex flex-wrap justify-center gap-1.5">
          {STARTER_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => askAi(prompt)}
              disabled={aiLoading}
              className="rounded-full border border-slate-800 bg-slate-950 px-3.5 py-1 text-xs text-slate-300 hover:border-sky-400 hover:text-white disabled:opacity-40"
            >
              {prompt}
            </button>
          ))}
        </div>

        <div className="mt-4 max-h-72 space-y-2.5 overflow-y-auto rounded-2xl border border-slate-800 bg-slate-950 p-4">
          {aiThread.map((m) => (
            <div
              key={m.id}
              className={`rounded-xl px-3.5 py-2.5 text-sm ${
                m.sender === 'client'
                  ? 'ml-auto max-w-[85%] border border-sky-500/30 bg-sky-500/15 text-sky-100'
                  : 'mr-auto max-w-[85%] border border-slate-800 bg-slate-900 text-slate-200'
              }`}
            >
              <div className="flex items-center justify-between gap-4 text-[11px] text-slate-400">
                <span className="font-semibold">{m.author}</span>
                <span>{m.time}</span>
              </div>
              <p className="mt-1 whitespace-pre-wrap">{m.text}</p>
            </div>
          ))}
          {aiLoading && <p className="text-center text-xs text-sky-300">Reviewing structural query...</p>}
          {aiError && <p role="alert" className="text-center text-xs text-red-400">{aiError}</p>}
        </div>

        <div className="mt-4 flex gap-2">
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
            className="flex-1 rounded-full border border-slate-800 bg-slate-950 px-4 py-2.5 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => askAi()}
            disabled={aiLoading}
            className="rounded-full bg-sky-500 px-6 py-2.5 text-sm font-bold text-slate-950 transition-colors hover:bg-sky-400 disabled:opacity-50"
          >
            Ask
          </button>
        </div>
      </section>
    </div>
  );
}
