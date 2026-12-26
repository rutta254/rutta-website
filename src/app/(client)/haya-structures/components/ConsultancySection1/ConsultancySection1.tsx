'use client';

import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import 'katex/dist/katex.min.css';

type Msg = { id: string; sender: string; author: string; text: string; time: string };
type AiMsg = { role: 'user' | 'assistant'; content: string };

const CONTACTS = [
  { label: 'Email', links: [['advisory@hayastructures.com', 'mailto:advisory@hayastructures.com']] },
  { label: 'Phone', links: [['+254 743 987 087', 'tel:+254743987087'], ['+254 735 547 721', 'tel:+254735547721']] },
  { label: 'WhatsApp', links: [['r.u.t.t.a', 'https://wa.me/r.u.t.t.a'], ['haya.structures', 'https://wa.me/haya.structures']] },
  { label: 'LinkedIn', links: [['Haya Structures LLC', 'https://www.linkedin.com/company/haya-structures-llc/']] },
  { label: 'TikTok', links: [['@haya.structures', 'https://www.tiktok.com/@haya.structures']] },
];

const SERVICES = [
  ['Direct Engineering Review', 'An independent second look at your design before you build.', 'Calculation and load path checks', 'Stability review', 'Code compliance: Eurocode, BS, ACI, AISC'],
  ['Site Inspection & Condition Audits', 'We check that what is on site matches the drawings, or find out why a structure is distressed.', 'Setting-out, cover and bar spacing', 'Crack mapping', 'Remedial advice'],
  ['Structural Calculations & Analysis', 'Clear calculations for new work and existing structures.', 'Frames and trusses', 'Retaining and basement walls', 'Foundations and serviceability'],
  ['Design & Detailing Schedules', 'Drawings and schedules your contractor can build from.', 'Member sizing', 'Reinforcement layouts and bar schedules', 'Tender and construction issue'],
  ['Value Engineering & Redesign', 'Reduce cost and material without giving up safety.', 'Slab depths and grid spans', 'Concrete grades', 'Steel tonnage'],
  ['Authority & Client Briefings', 'Plain written explanations for approvals and decisions.', 'Technical memos', 'Responses to reviewer comments', 'Method statement reviews'],
];

const PROMPTS = [
  'Slab thickness and cover for a 6.5 m span to Eurocode 2',
  'Compare Pratt and Warren trusses for an 18 m roof',
  'Key checks for a 3.5 m basement wall',
];

// The AI may write maths as \( \) or \[ \]; convert to the form the renderer reads
const tidy = (s: string) =>
  s.replace(/\\\[([\s\S]*?)\\\]/g, (_, m) => `\n$$\n${m}\n$$\n`)
   .replace(/\\\(([\s\S]*?)\\\)/g, (_, m) => `$${m}$`);

const field = 'w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-sm text-white focus:border-sky-400 focus:outline-none';
const button = 'rounded-xl bg-sky-400 px-6 py-3 text-sm font-bold text-slate-950 hover:bg-sky-300 disabled:opacity-50';

function Band({ title, sub, from, to, children }: { title: string; sub?: string; from: string; to: string; children: ReactNode }) {
  return (
    <section
      className="relative left-1/2 flex min-h-screen w-screen -translate-x-1/2 flex-col justify-center px-4 py-16 sm:px-8"
      style={{ background: `linear-gradient(to bottom, ${from}, ${to})` }}
    >
      <div className="mx-auto w-full max-w-5xl space-y-8">
        <div className="text-center">
          <h2 className="text-3xl font-black text-white sm:text-4xl">{title}</h2>
          {sub && <p className="mt-2 text-sm text-white/70">{sub}</p>}
        </div>
        {children}
      </div>
    </section>
  );
}

export default function ConsultancySection1() {
  const [open, setOpen] = useState('Email');
  const [chat, setChat] = useState<Msg[]>([]);
  const [draft, setDraft] = useState('');
  const [phone, setPhone] = useState('');
  const [scope, setScope] = useState(SERVICES[0][0]);
  const [status, setStatus] = useState('');
  const [sending, setSending] = useState(false);
  const [ai, setAi] = useState<AiMsg[]>([]);
  const [question, setQuestion] = useState('');
  const [thinking, setThinking] = useState(false);
  const [aiError, setAiError] = useState('');

  const loadChat = async () => {
    try {
      const res = await fetch('/api/inquiries?mine=1', { cache: 'no-store' });
      if (res.ok) setChat((await res.json()).inquiry?.messages ?? []);
    } catch {
      // try again on the next refresh
    }
  };

  useEffect(() => {
    loadChat();
    const timer = setInterval(loadChat, 15000);
    return () => clearInterval(timer);
  }, []);

  const send = async (e: FormEvent) => {
    e.preventDefault();
    if (!draft.trim() || sending) return;
    setSending(true);
    setStatus('Sending...');
    try {
      const res = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: draft, scope, phone }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error);
      setDraft('');
      setStatus('Sent. Your conversation is saved here.');
      await loadChat();
    } catch (err) {
      setStatus(err instanceof Error && err.message ? err.message : 'Could not send. Please try again.');
    } finally {
      setSending(false);
    }
  };

  const ask = async (text: string) => {
    if (!text.trim() || thinking) return;
    const next: AiMsg[] = [...ai, { role: 'user', content: text.trim() }];
    setAi(next);
    setQuestion('');
    setAiError('');
    setThinking(true);
    try {
      const res = await fetch('/api/structural-assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: next.slice(-8) }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.reply) throw new Error();
      setAi([...next, { role: 'assistant', content: String(data.reply) }]);
    } catch {
      setAiError('The assistant could not answer just now. Please try again.');
    } finally {
      setThinking(false);
    }
  };

  const active = CONTACTS.find((c) => c.label === open);

  return (
    <div className="w-full">
      <style>{'html,body{overflow-x:clip}'}</style>

      <Band title="Communication" from="#020617" to="#06182b">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {CONTACTS.map((c) => (
            <button
              key={c.label}
              type="button"
              aria-expanded={open === c.label}
              onClick={() => setOpen(c.label)}
              className={`rounded-2xl border px-4 py-5 text-sm font-bold transition ${
                open === c.label ? 'border-sky-300 bg-sky-400 text-slate-950' : 'border-white/10 bg-black/30 text-white hover:border-sky-400'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap justify-center gap-3">
          {active?.links.map(([text, href]) => (
            <a key={href} href={href} target={href.startsWith('http') ? '_blank' : undefined} rel="noreferrer"
              className="rounded-full border border-sky-400/40 bg-black/30 px-6 py-3 text-sm font-semibold text-sky-200 hover:bg-sky-400 hover:text-slate-950">
              {text}
            </a>
          ))}
        </div>
      </Band>

      <Band title="Our Services" sub="Civil and structural engineering, from first check to construction." from="#06182b" to="#0a2a4a">
        <div className="grid gap-5 md:grid-cols-2">
          {SERVICES.map(([title, detail, ...points]) => (
            <article key={title} className="rounded-3xl border border-white/10 bg-black/25 p-7 hover:border-sky-400/60">
              <h3 className="text-xl font-bold text-white">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-white/75">{detail}</p>
              <ul className="mt-4 list-disc space-y-1 pl-5 text-sm text-sky-200">
                {points.map((p) => <li key={p}>{p}</li>)}
              </ul>
            </article>
          ))}
        </div>
      </Band>

      <Band title="Chat With Us" sub="Your messages are saved, and our replies also reach your email." from="#0a2a4a" to="#0c3a5b">
        <div className="space-y-3 rounded-3xl border border-white/10 bg-black/25 p-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <select aria-label="Topic" value={scope} onChange={(e) => setScope(e.target.value)} className={field}>
              {SERVICES.map(([title]) => <option key={title} className="bg-slate-900">{title}</option>)}
            </select>
            <input type="tel" placeholder="Phone (optional)" value={phone} onChange={(e) => setPhone(e.target.value)} className={field} />
          </div>
          <div className="max-h-96 space-y-3 overflow-y-auto rounded-2xl bg-black/30 p-4">
            {chat.length === 0 && <p className="text-center text-sm text-white/60">No messages yet. Tell us about your project.</p>}
            {chat.map((m) => (
              <div key={m.id} className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm text-white ${m.sender === 'client' ? 'ml-auto bg-sky-500/25' : 'bg-white/10'}`}>
                <p className="text-[11px] text-white/60">{m.author} · {m.time}</p>
                <p className="mt-1 whitespace-pre-wrap">{m.text}</p>
              </div>
            ))}
          </div>
          <form onSubmit={send} className="flex gap-2">
            <input placeholder="Write your message..." maxLength={2000} value={draft} onChange={(e) => setDraft(e.target.value)} className={field} />
            <button type="submit" disabled={sending} className={button}>Send</button>
          </form>
          {status && <p className="text-center text-xs text-white/70">{status}</p>}
        </div>
      </Band>

      <Band title="Haya Structures AI Assistant" sub="Ask a structural engineering question and get an answer." from="#0c3a5b" to="#06182b">
        <div className="space-y-4 rounded-3xl border border-white/10 bg-black/25 p-5">
          {ai.length === 0 && (
            <div className="grid gap-3 sm:grid-cols-3">
              {PROMPTS.map((p) => (
                <button key={p} type="button" onClick={() => ask(p)} className="rounded-2xl border border-white/10 bg-black/30 p-4 text-left text-sm text-white/80 hover:border-sky-400">
                  {p}
                </button>
              ))}
            </div>
          )}
          {(ai.length > 0 || thinking) && (
            <div className="max-h-[32rem] space-y-4 overflow-y-auto">
              {ai.map((m, i) => (
                <div key={i} className={`rounded-2xl px-5 py-4 text-sm leading-relaxed text-white ${m.role === 'user' ? 'ml-auto max-w-[85%] bg-sky-500/25' : 'bg-black/40'}`}>
                  {m.role === 'user' ? m.content : (
                    <div className="space-y-3 [&_.katex-display]:overflow-x-auto [&_h1]:text-lg [&_h1]:font-bold [&_h2]:text-base [&_h2]:font-bold [&_h3]:font-bold [&_ol]:list-decimal [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:pl-5 [&_table]:block [&_table]:overflow-x-auto [&_td]:border [&_td]:border-white/20 [&_td]:p-2 [&_th]:border [&_th]:border-white/20 [&_th]:p-2">
                      <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
                        {tidy(m.content)}
                      </ReactMarkdown>
                    </div>
                  )}
                </div>
              ))}
              {thinking && <p className="text-center text-xs text-sky-300">Working on your answer...</p>}
            </div>
          )}
          {aiError && <p role="alert" className="text-center text-xs text-rose-300">{aiError}</p>}
          <form onSubmit={(e) => { e.preventDefault(); ask(question); }} className="flex gap-2">
            <input placeholder="Ask your question..." value={question} onChange={(e) => setQuestion(e.target.value)} className={field} />
            <button type="submit" disabled={thinking} className={button}>Ask</button>
          </form>
          <p className="text-center text-xs text-white/50">Preliminary guidance only. A qualified engineer should verify final designs.</p>
        </div>
      </Band>
    </div>
  );
}