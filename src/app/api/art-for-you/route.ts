import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getIsAdmin } from '@/lib/isAdmin';

export const dynamic = 'force-dynamic';

const KINDS = new Set(['video', 'series', 'stills']);
const RATIOS = new Set(['16:9', '3:4', '9:16']);

const text = (v: unknown) => String(v ?? '').trim();

export async function GET(req: NextRequest) {
  try {
    const kind = req.nextUrl.searchParams.get('kind');
    const items = await prisma.artForYouItem.findMany({
      where: kind && KINDS.has(kind) ? { kind } : {},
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
    if (!(await getIsAdmin()).isAdmin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const kind: string = KINDS.has(body?.kind) ? body.kind : 'video';

    const item = await prisma.artForYouItem.create({
      data: {
        title: text(body?.title) || 'Untitled Cut',
        kind,
        role: text(body?.role) || 'Visual Artist',
        year: text(body?.year) || '2026',
        summary: text(body?.summary),
        youtubeUrl: text(body?.youtubeUrl) || null,
        imageUrl: text(body?.imageUrl) || null,
        aspectRatio: RATIOS.has(body?.aspectRatio) ? body.aspectRatio : kind === 'stills' ? '3:4' : '16:9',
        scriptText: kind === 'series' ? text(body?.scriptText) || null : null,
        location: kind === 'stills' ? text(body?.location) || null : null,
        taggedPeople:
          kind === 'stills' && Array.isArray(body?.taggedPeople)
            ? body.taggedPeople.map(text).filter(Boolean)
            : [],
        accentTag: text(body?.accentTag) || 'Visual',
        sortOrder: Number(body?.sortOrder) || 0,
      },
    });

    return NextResponse.json({ item }, { status: 201 });
  } catch (err) {
    console.error('POST /api/art-for-you failed:', err);
    return NextResponse.json({ error: 'Failed to create Art4U item.' }, { status: 500 });
  }
}