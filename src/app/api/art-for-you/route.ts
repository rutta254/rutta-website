import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(req: NextRequest) {
  const kind = req.nextUrl.searchParams.get('kind');
  const where = kind && kind !== 'all' ? { kind } : {};

  const items = await prisma.artForYouItem.findMany({
    where,
    orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
  });

  return NextResponse.json({ items });
}

export async function POST(req: NextRequest) {
  const body = await req.json();

  const item = await prisma.artForYouItem.create({
    data: {
      title: String(body.title ?? '').trim() || 'Untitled Cut',
      kind: ['video', 'series', 'stills'].includes(body.kind) ? body.kind : 'video',
      role: String(body.role ?? 'Visual Artist').trim(),
      year: String(body.year ?? '2026').trim(),
      summary: String(body.summary ?? '').trim(),
      youtubeUrl: body.youtubeUrl ? String(body.youtubeUrl).trim() : null,
      imageUrl: body.imageUrl ? String(body.imageUrl).trim() : null,
      accentTag:
        String(body.accentTag ?? '').trim() ||
        (body.kind === 'series' ? 'Series' : body.kind === 'stills' ? 'Mobile Still' : 'Video'),
      sortOrder: Number.isFinite(Number(body.sortOrder)) ? Number(body.sortOrder) : 0,
    },
  });

  return NextResponse.json({ item }, { status: 201 });
}
