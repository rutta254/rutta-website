'use client';

import { useEffect, useState, type FormEvent } from 'react';

type Msg = { id: string; userId: string; name: string; email: string; sender: string; text: string };

export default function FeedsChatAdmin() {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [selected, setSelected] = useState('');
  const [reply, setReply] = useState('');

  const load = async () => {
    const res = await fetch('/api/haya-feeds/chat', { cache: 'no-store' });
    if (res.ok) setMessages((await res.json()).messages);
  };

  useEffect(() => {
    load();
    const timer = setInterval(load, 15000);
    return () => clearInterval(timer);
  }, []);

  // Latest message per client, newest first
  const latest = [...new Map(messages.map((m) => [m.userId, m])).values()].reverse();
  const thread = messages.filter((m) => m.userId === selected);

  const send = async (e: FormEvent) => {
    e.preventDefault();
    if (!reply.trim()) return;
    const res = await fetch('/api/haya-feeds/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: selected, message: reply }),
    });
    if (res.ok) {
      setReply('');
      await load();
    }
  };

  return (
    <div className="space-y-3">
      <h2 className="text-lg font-bold text-white">Client chats</h2>
      {latest.length === 0 && <p className="text-sm text-slate-500">No chats yet.</p>}
      <div className="flex flex-wrap gap-2">
        {latest.map((m) => (
          <button key={m.userId} type="button" onClick={() => setSelected(m.userId)}
            className={`rounded-full border px-3 py-1.5 text-xs font-bold ${selected === m.userId ? 'bg-lime-400 text-slate-950' : 'border-slate-700 text-slate-300'}`}>
            {m.name} · {m.sender === 'client' ? 'waiting' : 'replied'}
          </button>
        ))}
      </div>
      {selected && (
        <>
          <p className="text-xs text-slate-400">{thread[0]?.email}</p>
          <div className="max-h-72 space-y-2 overflow-y-auto rounded-xl bg-slate-950 p-3">
            {thread.map((m) => (
              <p key={m.id} className={`max-w-[85%] rounded-xl px-3 py-2 text-sm text-white ${m.sender === 'admin' ? 'ml-auto bg-lime-500/25' : 'bg-white/10'}`}>
                {m.text}
              </p>
            ))}
          </div>
          <form onSubmit={send} className="flex gap-2">
            <input value={reply} maxLength={2000} onChange={(e) => setReply(e.target.value)} placeholder="Write your reply..."
              className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-white" />
            <button type="submit" className="rounded-lg bg-lime-400 px-4 text-sm font-bold text-slate-950">Reply</button>
          </form>
        </>
      )}
    </div>
  );
}