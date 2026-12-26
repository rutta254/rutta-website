'use client';

import { useState } from 'react';

export default function PayButton({ kind, orderId }: { kind: string; orderId: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const pay = async () => {
    setBusy(true);
    setError('');
    const res = await fetch('/api/payments/init', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kind, orderId }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.url) return window.location.assign(data.url);
    setError(data.error || 'Could not start the payment.');
    setBusy(false);
  };

  return (
    <div className="mt-2">
      <button type="button" onClick={pay} disabled={busy} className="rounded-lg bg-amber-400 px-4 py-2 text-xs font-extrabold text-slate-950 disabled:opacity-50">
        {busy ? 'Opening checkout...' : 'Pay now'}
      </button>
      {error && <p className="mt-1 text-rose-300">{error}</p>}
    </div>
  );
}