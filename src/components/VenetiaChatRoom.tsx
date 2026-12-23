'use client';

import { useEffect, useState } from 'react';

type ChatMessage = {
  id: string;
  sender: 'buyer' | 'admin';
  senderName: string;
  text: string;
  createdAt: string;
};

export default function VenetiaChatRoom({
  listingSlug,
  listingName,
  isAdmin = false,
}: {
  listingSlug: string;
  listingName: string;
  isAdmin?: boolean;
}) {
  const [threadId, setThreadId] = useState<string>('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [buyerLabel, setBuyerLabel] = useState('Buyer');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    const storageKey = `venetia_thread_${listingSlug}`;
    const existing = window.localStorage.getItem(storageKey);
    const id = existing || `thread-${listingSlug}-${crypto.randomUUID().slice(0, 8)}`;
    window.localStorage.setItem(storageKey, id);
    setThreadId(id);

    let active = true;
    async function poll() {
      try {
        const res = await fetch(
          `/api/venetia/chat?slug=${encodeURIComponent(listingSlug)}&threadId=${encodeURIComponent(id)}`,
          { cache: 'no-store' }
        );
        if (res.ok && active) {
          const data = await res.json();
          if (Array.isArray(data.messages)) setMessages(data.messages);
        }
      } catch {
        // Ignore transient poll errors
      }
    }

    poll();
    const timer = window.setInterval(poll, 4000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [listingSlug]);

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault();
    const text = draft.trim();
    if (!text || !threadId || sending) return;

    setSending(true);
    try {
      const res = await fetch('/api/venetia/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          threadId,
          listingSlug,
          sender: isAdmin ? 'admin' : 'buyer',
          senderName: isAdmin ? 'Venetia Admin' : buyerLabel.trim() || 'Buyer',
          text,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.message) setMessages((prev) => [...prev, data.message]);
        setDraft('');
      }
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="rounded-2xl bg-black/40 border border-white/15 p-4 flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2">
        <div>
          <h3 className="text-sm font-black text-white">Pre-Purchase Chat — {listingName}</h3>
          <p className="text-[11px] text-white/65">
            Ask about seats, delivery channel, or custom specs before buying.
          </p>
        </div>
        {!isAdmin && (
          <input
            value={buyerLabel}
            onChange={(e) => setBuyerLabel(e.target.value)}
            placeholder="Your name / handle"
            className="w-36 rounded-lg bg-slate-950/80 border border-white/15 px-2.5 py-1 text-xs text-white"
          />
        )}
      </div>

      <div className="h-56 overflow-y-auto space-y-2 pr-1">
        {messages.length === 0 ? (
          <p className="text-xs text-white/50 text-center py-12">
            No messages yet. Start a conversation with the Venetia admin.
          </p>
        ) : (
          messages.map((m) => (
            <div
              key={m.id}
              className={`rounded-xl px-3 py-2 text-xs max-w-[85%] ${
                m.sender === 'admin'
                  ? 'ml-auto bg-amber-400/20 border border-amber-400/40 text-amber-100'
                  : 'bg-white/10 border border-white/10 text-white'
              }`}
            >
              <div className="text-[10px] font-bold opacity-75 mb-0.5">{m.senderName}</div>
              <div>{m.text}</div>
            </div>
          ))
        )}
      </div>

      <form onSubmit={sendMessage} className="flex gap-2">
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={isAdmin ? 'Reply to buyer...' : 'Type your inquiry...'}
          className="flex-1 rounded-xl bg-slate-950/80 border border-white/15 px-3 py-2 text-xs text-white"
        />
        <button
          type="submit"
          disabled={sending}
          className="px-4 py-2 rounded-xl bg-amber-400 text-slate-950 text-xs font-extrabold hover:bg-amber-300 disabled:opacity-50 cursor-pointer"
        >
          Send
        </button>
      </form>
    </div>
  );
}
