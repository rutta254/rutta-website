import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

const ALLOWED_KINDS = new Set(['video', 'series', 'stills']);
const ALLOWED_RATIOS = new Set(['16:9', '3:4', '9:16']);

function normalizeTaggedPeople(input: unknown): string[] {
  if (Array.isArray(input)) {
    return input.map((v) => String(v).trim()).filter(Boolean);
  }
  if (typeof input === 'string') {
    return input
      .split(',')
      .map((v) => v.trim())
      .filter(Boolean);
  }
  return [];
}

export async function GET(req: NextRequest) {
  try {
    const kind = req.nextUrl.searchParams.get('kind');
    const where = kind && ALLOWED_KINDS.has(kind) ? { kind } : {};

    const items = await prisma.artForYouItem.findMany({
      where,
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
    });

    return NextResponse.json({ items });
  } catch (err) {
    console.error('GET /api/art-for-you failed:', err);
    return NextResponse.json({ error: 'Failed to load Art4U items.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const kind = ALLOWED_KINDS.has(body?.kind) ? body.kind : 'video';
    const aspectRatio = ALLOWED_RATIOS.has(body?.aspectRatio)
      ? body.aspectRatio
      : kind === 'stills'
        ? '3:4'
        : '16:9';

    const item = await prisma.artForYouItem.create({
      data: {
        title: String(body?.title ?? '').trim() || 'Untitled Cut',
        kind,
        role: String(body?.role ?? 'Visual Artist').trim(),
        year: String(body?.year ?? '2026').trim(),
        summary: String(body?.summary ?? '').trim(),
        youtubeUrl: body?.youtubeUrl ? String(body.youtubeUrl).trim() : null,
        imageUrl: body?.imageUrl ? String(body.imageUrl).trim() : null,
        aspectRatio,
        scriptText:
          kind === 'series' && body?.scriptText ? String(body.scriptText).trim() : null,
        location:
          kind === 'stills' && body?.location ? String(body.location).trim() : null,
        taggedPeople: kind === 'stills' ? normalizeTaggedPeople(body?.taggedPeople) : [],
        accentTag:
          String(body?.accentTag ?? '').trim() ||
          (kind === 'series' ? 'Series' : kind === 'stills' ? 'Mobile Still' : 'Video'),
        sortOrder: Number.isFinite(Number(body?.sortOrder)) ? Number(body.sortOrder) : 0,
      },
    });

    return NextResponse.json({ item }, { status: 201 });
  } catch (err) {
    console.error('POST /api/art-for-you failed:', err);
    return NextResponse.json({ error: 'Failed to create Art4U item.' }, { status: 500 });
  }
}
