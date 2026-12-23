import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const SYMBOLS = ['EUR/USD', 'XAU/USD', 'EUR/GBP', 'USD/JPY'];
const CACHE_MS = 30_000;

let cache: { at: number; prices: Record<string, string | null> } | null = null;

export async function GET() {
  const apiKey = (
    process.env.TWELVE_DATA_API_KEY ||
    process.env.TWELVEDATA_API_KEY
  )?.trim();

  if (!apiKey) {
    return NextResponse.json({ error: 'Market feed is not configured.' }, { status: 503 });
  }

  if (cache && Date.now() - cache.at < CACHE_MS) {
    return NextResponse.json({ prices: cache.prices });
  }

  try {
    const res = await fetch(
      `https://api.twelvedata.com/price?symbol=${encodeURIComponent(
        SYMBOLS.join(',')
      )}&apikey=${encodeURIComponent(apiKey)}`,
      { cache: 'no-store' }
    );
    const data = await res.json();

    if (!res.ok || !data || data.status === 'error' || data.code) {
      return NextResponse.json(
        { error: data?.message || 'Market feed unavailable.' },
        { status: 502 }
      );
    }

    const prices: Record<string, string | null> = {};
    for (const symbol of SYMBOLS) {
      const entry = data[symbol];
      prices[symbol] = entry && !entry.code ? (entry.price ?? null) : null;
    }

    cache = { at: Date.now(), prices };
    return NextResponse.json({ prices });
  } catch {
    return NextResponse.json({ error: 'Market feed unavailable.' }, { status: 502 });
  }
}
