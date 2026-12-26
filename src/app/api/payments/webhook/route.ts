import { NextResponse } from 'next/server';
import { createHmac, timingSafeEqual } from 'crypto';
import { settle } from '@/lib/payments';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const raw = await req.text();
  const key = process.env.PAYSTACK_SECRET_KEY;
  const given = Buffer.from(req.headers.get('x-paystack-signature') ?? '');
  const expected = Buffer.from(key ? createHmac('sha512', key).update(raw).digest('hex') : '');

  // Only accept messages signed by Paystack
  if (!key || given.length !== expected.length || !timingSafeEqual(given, expected)) {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
  }

  const event = JSON.parse(raw);
  if (event.event === 'charge.success') await settle(event.data.reference);
  return NextResponse.json({ received: true });
}