'use client';

import { useEffect, useState } from 'react';
import PayButton from '@/components/PayButton';

type Order = {
  id: string; orderCode: string; quantity: number; totalKes: number;
  status: string; item: { title: string };
};

export default function MerakiOrders({ refresh = 0 }: { refresh?: number }) {
  const [orders, setOrders] = useState<Order[]>([]);

  useEffect(() => {
    const load = async () => {
      const res = await fetch('/api/meraki/orders?mine=1', { cache: 'no-store' });
      if (res.ok) setOrders((await res.json()).orders);
    };
    load();
    const timer = setInterval(load, 30000);
    return () => clearInterval(timer);
  }, [refresh]);

  if (!orders.length) return null;

  return (
    <section id="orders" className="mx-auto max-w-3xl space-y-3 rounded-2xl border border-white/15 bg-black/40 p-5">
      <h2 className="text-center text-lg font-black text-white">My orders</h2>
      {orders.map((o) => (
        <div key={o.id} className="rounded-xl bg-black/30 p-3 text-sm text-white/85">
          <p><b>{o.orderCode}</b> · {o.quantity} x {o.item.title} · KES {o.totalKes.toLocaleString()}</p>
          <p className="text-xs font-bold text-emerald-300">
            {o.status === 'PENDING' ? 'Waiting for confirmation' : o.status}
          </p>
          {o.status === 'CONFIRMED' && o.totalKes > 0 && <PayButton kind="meraki" orderId={o.id} />}
        </div>
      ))}
    </section>
  );
}