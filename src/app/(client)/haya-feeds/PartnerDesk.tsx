'use client';

import { useEffect, useState, type FormEvent } from 'react';

type Msg = { id: string; sender: string; text: string; createdAt: string };

const CONTACTS = [
  ['hayafeeds@gmail.com', 'mailto:hayafeeds@gmail.com'],
  ['+254 743 987 087', 'tel:+254743987087'],
  ['+254 735 547 721', 'tel:+254735547721'],
];

export default function PartnerDesk() {
  const [chat, setChat] = useState<Msg[]>([]);
  const [draft, setDraft] = useState('');
  const [status, setStatus] = useState('');

  const load = async () => {
    const res = await fetch('/api/haya-feeds/chat?mine=1', { cache: 'no-store' });
    if (res.ok) setChat((await res.json()).messages);
  };

  useEffect(() => {
    load();
    const timer = setInterval(load, 15000);
    return () => clearInterval(timer);
  }, []);

  const send = async (e: FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    setStatus('Sending...');
    const res = await fetch('/api/haya-feeds/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: draft }),
    });
    if (!res.ok) return setStatus('Could not send. Please try again.');
    setDraft('');
    setStatus('');
    await load();
  };

  return (
    <div className="mx-auto mt-6 max-w-4xl space-y-4 rounded-2xl border border-amber-300/30 bg-black/30 p-5">
      <h3 className="text-center text-lg font-bold text-white">Partner with Haya Feeds</h3>
      <div className="flex flex-wrap justify-center gap-2">
        {CONTACTS.map(([label, href]) => (
          <a key={href} href={href} className="rounded-full border border-amber-300/40 px-4 py-2 text-sm text-amber-200 hover:bg-amber-400 hover:text-slate-950">
            {label}
          </a>
        ))}
      </div>
      <div className="max-h-72 space-y-2 overflow-y-auto rounded-xl bg-black/30 p-3 text-left">
        {chat.length === 0 && <p className="text-center text-sm text-white/60">Start a conversation with us.</p>}
        {chat.map((m) => (
          <div key={m.id} className={`max-w-[85%] rounded-xl px-3 py-2 text-sm text-white ${m.sender === 'client' ? 'ml-auto bg-emerald-500/30' : 'bg-white/10'}`}>
            <p className="text-[10px] text-white/60">{m.sender === 'client' ? 'You' : 'Haya Feeds'} · {new Date(m.createdAt).toLocaleString('en-KE')}</p>
            <p className="whitespace-pre-wrap">{m.text}</p>
          </div>
        ))}
      </div>
      <form onSubmit={send} className="flex gap-2">
        <input value={draft} maxLength={2000} onChange={(e) => setDraft(e.target.value)} placeholder="Write your message..."
          className="w-full rounded-xl border border-white/15 bg-slate-950 px-3 py-2.5 text-sm text-white focus:outline-none" />
        <button type="submit" className="rounded-xl bg-amber-400 px-5 text-sm font-extrabold text-slate-950">Send</button>
      </form>
      {status && <p className="text-center text-xs text-white/70">{status}</p>}
    </div>
  );
}