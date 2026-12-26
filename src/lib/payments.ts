import { prisma } from '@/lib/prisma';
import { sendHayaEmail } from '@/lib/notify-haya';

const OPEN = ['PENDING', 'CONFIRMED'];

export const PAYABLE = {
  feed: {
    returnTo: '/haya-feeds#feeds',
    notify: 'hayafeeds@gmail.com',
    async find(orderId: string, userId: string) {
      const o = await prisma.feedOrder.findFirst({ where: { id: orderId, userId } });
      return o && OPEN.includes(o.status) ? { amount: o.totalPrice } : null;
    },
    async markPaid(orderId: string) {
      await prisma.feedOrder.updateMany({ where: { id: orderId, status: { in: OPEN } }, data: { status: 'PAID' } });
    },
  },
  meraki: {
    returnTo: '/meraki-ranch#orders',
    notify: 'the_subsaharan@proton.me',
    async find(orderId: string, userId: string) {
      const o = await prisma.merakiOrder.findFirst({ where: { id: orderId, userId } });
      return o && o.status === 'CONFIRMED' && o.totalKes > 0 ? { amount: o.totalKes } : null;
    },
    async markPaid(orderId: string) {
      await prisma.merakiOrder.updateMany({ where: { id: orderId, status: { in: OPEN } }, data: { status: 'PAID' } });
    },
  },
};

export type PayKind = keyof typeof PAYABLE;

export async function paystack(path: string, body?: unknown) {
  const key = process.env.PAYSTACK_SECRET_KEY;
  if (!key) throw new Error('PAYSTACK_SECRET_KEY is not set');
  const res = await fetch(`https://api.paystack.co${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
    cache: 'no-store',
  });
  const json = await res.json();
  if (!res.ok || !json.status) throw new Error(json.message || 'Paystack request failed');
  return json.data;
}

export async function settle(reference: string) {
  const payment = await prisma.payment.findUnique({ where: { reference } });
  if (!payment || payment.status === 'PAID') return payment;

  const data = await paystack(`/transaction/verify/${encodeURIComponent(reference)}`);
  if (data.status !== 'success' || data.currency !== 'KES' || data.amount !== payment.amount * 100) {
    return payment;
  }

  const target = PAYABLE[payment.kind as PayKind];
  await target.markPaid(payment.orderId);
  const { count } = await prisma.payment.updateMany({
    where: { reference, status: { not: 'PAID' } },
    data: { status: 'PAID', channel: data.channel, paidAt: new Date() },
  });
  if (count) {
    await sendHayaEmail(target.notify, `Payment received: KES ${payment.amount}`,
      `From: ${payment.email}\nMethod: ${data.channel}\nReference: ${reference}`);
  }
  return { ...payment, status: 'PAID' };
}