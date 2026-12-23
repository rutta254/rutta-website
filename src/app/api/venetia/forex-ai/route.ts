import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  const { pair = 'EUR/USD', bias = '', riskRule = '', question = '' } = await req.json();
  const reply = [
    `${pair} review: ${question}`,
    bias ? `Bias note: ${bias}.` : '',
    riskRule ? `Risk guard: ${riskRule}.` : '',
    'Verify spread, session overlap, and invalidation before executing.',
  ]
    .filter(Boolean)
    .join(' ');

  return NextResponse.json({ reply });
}
