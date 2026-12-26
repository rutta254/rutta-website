import { NextResponse } from 'next/server';
import { PAYABLE, settle, type PayKind } from '@/lib/payments';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const url = new URL(req.url);
  let returnTo = '/hub';
  try {
    const payment = await settle(url.searchParams.get('reference') ?? '');
    if (payment) returnTo = PAYABLE[payment.kind as PayKind].returnTo;
  } catch (error) {
    console.error('Payment check failed:', error);
  }
  return NextResponse.redirect(new URL(returnTo, url.origin));
}