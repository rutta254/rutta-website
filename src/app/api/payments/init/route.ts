import { NextResponse } from 'next/server';
import { randomBytes } from 'crypto';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { PAYABLE, paystack, settle, type PayKind } from '@/lib/payments';

export const dynamic = 'force-dynamic';

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    const userId = session?.user?.id;
    const email = session?.user?.email;
    if (!userId || !email) return fail('Please sign in.', 401);

    const body = await req.json().catch(() => null);
    const kind = String(body?.kind) as PayKind;
    const orderId = String(body?.orderId ?? '');
    if (!Object.hasOwn(PAYABLE, kind)) return fail('Unknown payment type.', 400);

    // Catch an earlier payment that succeeded but was not recorded yet
    const earlier = await prisma.payment.findMany({ where: { kind, orderId, userId } });
    for (const p of earlier) await settle(p.reference).catch(() => null);

    const item = await PAYABLE[kind].find(orderId, userId);
    if (!item) return fail('This order is already paid or closed.', 400);

    const reference = `RG-${Date.now()}-${randomBytes(4).toString('hex')}`;
    await prisma.payment.create({
      data: { reference, userId, email, kind, orderId, amount: item.amount },
    });

    const data = await paystack('/transaction/initialize', {
      email,
      amount: item.amount * 100,
      currency: 'KES',
      reference,
      callback_url: `${new URL(req.url).origin}/api/payments/callback`,
    });
    return NextResponse.json({ url: data.authorization_url });
  } catch (error) {
    console.error('Payment start failed:', error);
    return fail('Could not start the payment. Please try again.', 500);
  }
}