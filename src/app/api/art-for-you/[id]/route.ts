import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getIsAdmin } from '@/lib/isAdmin';

export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ id: string }> };

const KINDS = new Set(['video', 'series', 'stills']);
const RATIOS = new Set(['16:9', '3:4', '9:16']);

const text = (v: unknown) => String(v ?? '').trim();
const unauthorized = () => NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

export async function PATCH(req: NextRequest, ctx: Ctx) {
  try {
    if (!(await getIsAdmin()).isAdmin) return unauthorized();

    const { id } = await ctx.params;
    const body = await req.json();
    const kind: string = KINDS.has(body?.kind) ? body.kind : 'video';

    const item = await prisma.artForYouItem.update({
      where: { id },
      data: {
        title: text(body?.title) || 'Untitled Cut',
        kind,
        role: text(body?.role) || 'Visual Artist',
        year: text(body?.year) || '2026',
        summary: text(body?.summary),
        youtubeUrl: text(body?.youtubeUrl) || null,
        imageUrl: text(body?.imageUrl) || null,
        aspectRatio: RATIOS.has(body?.aspectRatio) ? body.aspectRatio : '16:9',
        scriptText: kind === 'series' ? text(body?.scriptText) || null : null,
        location: kind === 'stills' ? text(body?.location) || null : null,
        taggedPeople:
          kind === 'stills' && Array.isArray(body?.taggedPeople)
            ? body.taggedPeople.map(text).filter(Boolean)
            : [],
        accentTag: text(body?.accentTag) || 'Visual',
      },
    });

    return NextResponse.json({ item });
  } catch (err) {
    console.error('PATCH /api/art-for-you failed:', err);
    return NextResponse.json({ error: 'Failed to update item.' }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, ctx: Ctx) {
  try {
    if (!(await getIsAdmin()).isAdmin) return unauthorized();

    const { id } = await ctx.params;
    await prisma.artForYouItem.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('DELETE /api/art-for-you failed:', err);
    return NextResponse.json({ error: 'Failed to delete item.' }, { status: 500 });
  }
}