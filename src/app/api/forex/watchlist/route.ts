import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const DEFAULT_PAIRS = ['EUR/USD', 'GBP/USD', 'USD/JPY', 'USD/KES', 'XAU/USD'];

type TwelveDataQuote = {
  status?: string;
  code?: number | string;
  message?: string;
  close?: string;
  change?: string;
  percent_change?: string;
  datetime?: string;
};

export async function GET(req: NextRequest) {
  const apiKey = (
    process.env.TWELVE_DATA_API_KEY ||
    process.env.TWELVEDATA_API_KEY
  )?.trim();

  if (!apiKey) {
    return NextResponse.json(
      { error: 'TWELVE_DATA_API_KEY is not configured.', quotes: [] },
      { status: 503 }
    );
  }

  const rawSymbols = req.nextUrl.searchParams.get('symbols');
  const symbols = (rawSymbols ? rawSymbols.split(',') : DEFAULT_PAIRS)
    .map((s) => s.trim().toUpperCase())
    .filter(Boolean)
    .slice(0, 8);

  const url = new URL('https://api.twelvedata.com/quote');
  url.searchParams.set('symbol', symbols.join(','));
  url.searchParams.set('apikey', apiKey);

  try {
    const res = await fetch(url.toString(), { cache: 'no-store' });
    const data = (await res.json()) as TwelveDataQuote | Record<string, TwelveDataQuote>;

    if (!res.ok) {
      return NextResponse.json(
        { error: (data as TwelveDataQuote)?.message || 'Twelve Data request failed.', quotes: [] },
        { status: 502 }
      );
    }

    const singleObj = data as TwelveDataQuote;
    if (singleObj?.status === 'error') {
      return NextResponse.json(
        { error: singleObj.message || 'Twelve Data request failed.', quotes: [] },
        { status: 502 }
      );
    }

    const isSingle =
      symbols.length === 1 &&
      typeof singleObj?.close !== 'undefined' &&
      typeof (data as Record<string, TwelveDataQuote>)?.[symbols[0]] === 'undefined';

    const entries: Array<[string, TwelveDataQuote]> = isSingle
      ? [[symbols[0], singleObj]]
      : Object.entries(data as Record<string, TwelveDataQuote>);

    const quotes = entries.map(([symbol, q]) => {
      const isErrorEntry = q?.status === 'error' || typeof q?.code !== 'undefined';
      return {
        symbol,
        close: isErrorEntry ? null : (q?.close ?? null),
        change: isErrorEntry ? null : (q?.change ?? null),
        percentChange: isErrorEntry ? null : (q?.percent_change ?? null),
        datetime: isErrorEntry ? null : (q?.datetime ?? null),
        error: isErrorEntry ? (q?.message ?? 'Quote unavailable') : null,
      };
    });

    return NextResponse.json({ quotes, updatedAt: new Date().toISOString() });
  } catch {
    return NextResponse.json(
      { error: 'Unable to reach Twelve Data.', quotes: [] },
      { status: 502 }
    );
  }
}
