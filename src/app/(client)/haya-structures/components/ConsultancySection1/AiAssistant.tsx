'use client';

import { useEffect, useState, type FormEvent } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import 'katex/dist/katex.min.css';

type Msg = { role: 'user' | 'assistant'; content: string };
type Chat = { id: string; title: string };

const PROMPTS = [
  'Slab thickness and cover for a 6.5 m span to Eurocode 2',
  'Compare Pratt and Warren trusses for an 18 m roof',
  'Key checks for a 3.5 m basement wall',
];

const tidy = (s: string) =>
  s.replace(/\\\[([\s\S]*?)\\\]/g, (_, m) => `\n$$\n${m}\n$$\n`)
   .replace(/\\\(([\s\S]*?)\\\)/g, (_, m) => `$${m}$`);

export default function AiAssistant() {
  const [chats, setChats] = useState<Chat[]>([]);
  const [chatId, setChatId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [question, setQuestion] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const loadChats = async () => {
    const res = await fetch('/api/ai-chats', { cache: 'no-store' });
    if (res.ok) setChats((await res.json()).chats);
  };

  useEffect(() => {
    loadChats();
  }, []);

  const openChat = async (id: string) => {
    setError('');
    const res = await fetch(`/api/ai-chats?id=${id}`, { cache: 'no-store' });
    if (!res.ok) return setError('Could not open that chat.');
    setMessages((await res.json()).messages);
    setChatId(id);
  };

  const newChat = () => {
    setChatId(null);
    setMessages([]);
    setError('');
  };

  const ask = async (text: string) => {
    const q = text.trim();
    if (!q || busy) return;
    const next: Msg[] = [...messages, { role: 'user', content: q }];
    setMessages(next);
    setQuestion('');
    setError('');
    setBusy(true);
    try {
      const res = await fetch('/api/structural-assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: next.slice(-8) }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.reply) throw new Error();
      const answer = String(data.reply);
      setMessages([...next, { role: 'assistant', content: answer }]);

      const saved = await fetch('/api/ai-chats', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: chatId, question: q, answer }),
      });
      if (saved.ok) {
        setChatId((await saved.json()).id);
        await loadChats();
      } else {
        setError('This answer could not be saved.');
      }
    } catch {
      setError('The assistant could not answer just now. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    ask(question);
  };

  return (
    <section
      className="relative left-1/2 flex min-h-screen w-screen -translate-x-1/2 flex-col justify-center px-4 py-16 sm:px-8"
      style={{ background: 'linear-gradient(to bottom, #0c3a5b, #06182b)' }}
    >
      <div className="mx-auto w-full max-w-6xl space-y-8">
        <div className="text-center">
          <h2 className="text-3xl font-black text-white sm:text-4xl">Haya Structures AI Assistant</h2>
          <p className="mt-2 text-sm text-white/70">Ask a structural engineering question and get an answer.</p>
        </div>

        <div className="flex flex-col gap-4 rounded-3xl border border-white/10 bg-black/25 p-4 md:flex-row">
          <aside className="space-y-2 md:w-64 md:shrink-0">
            <button type="button" onClick={newChat} disabled={busy} className="w-full rounded-xl bg-sky-400 px-4 py-2.5 text-sm font-bold text-slate-950">
              + New chat
            </button>
            <div className="max-h-40 space-y-1 overflow-y-auto md:max-h-[30rem]">
              {chats.map((c) => (
                <button key={c.id} type="button" title={c.title} disabled={busy} onClick={() => openChat(c.id)}
                  className={`block w-full truncate rounded-lg px-3 py-2 text-left text-sm ${c.id === chatId ? 'bg-sky-500/25 text-white' : 'text-white/70 hover:bg-white/10'}`}>
                  {c.title}
                </button>
              ))}
            </div>
          </aside>

          <div className="min-w-0 flex-1 space-y-4">
            <div className="h-[28rem] space-y-4 overflow-y-auto rounded-2xl bg-black/30 p-4">
              {messages.length === 0 && PROMPTS.map((p) => (
                <button key={p} type="button" onClick={() => ask(p)} className="block w-full rounded-xl border border-white/10 p-4 text-left text-sm text-white/80 hover:border-sky-400">
                  {p}
                </button>
              ))}
              {messages.map((m, i) => (
                <div key={i} className={`rounded-2xl px-5 py-4 text-sm leading-relaxed text-white ${m.role === 'user' ? 'ml-auto max-w-[85%] bg-sky-500/25' : 'bg-black/40'}`}>
                  {m.role === 'user' ? m.content : (
                    <div className="space-y-3 [&_.katex-display]:overflow-x-auto [&_h1]:font-bold [&_h2]:font-bold [&_h3]:font-bold [&_ol]:list-decimal [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:pl-5 [&_table]:block [&_table]:overflow-x-auto [&_td]:border [&_td]:border-white/20 [&_td]:p-2 [&_th]:border [&_th]:border-white/20 [&_th]:p-2">
                      <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
                        {tidy(m.content)}
                      </ReactMarkdown>
                    </div>
                  )}
                </div>
              ))}
              {busy && <p className="text-center text-xs text-sky-300">Working on your answer...</p>}
            </div>
            {error && <p role="alert" className="text-center text-xs text-rose-300">{error}</p>}
            <form onSubmit={submit} className="flex gap-2">
              <input value={question} onChange={(e) => setQuestion(e.target.value)} maxLength={4000} placeholder="Ask your question..."
                className="w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-sm text-white focus:border-sky-400 focus:outline-none" />
              <button type="submit" disabled={busy} className="rounded-xl bg-sky-400 px-6 py-3 text-sm font-bold text-slate-950 disabled:opacity-50">Ask</button>
            </form>
            <p className="text-center text-xs text-white/50">Preliminary guidance only. A qualified engineer should verify final designs.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
