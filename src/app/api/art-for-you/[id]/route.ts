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

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();

    const nextKind =
      body?.kind !== undefined && ALLOWED_KINDS.has(body.kind)
        ? String(body.kind)
        : undefined;

    const item = await prisma.artForYouItem.update({
      where: { id },
      data: {
        ...(body?.title !== undefined ? { title: String(body.title).trim() } : {}),
        ...(nextKind !== undefined ? { kind: nextKind } : {}),
        ...(body?.role !== undefined ? { role: String(body.role).trim() } : {}),
        ...(body?.year !== undefined ? { year: String(body.year).trim() } : {}),
        ...(body?.summary !== undefined ? { summary: String(body.summary).trim() } : {}),
        ...(body?.youtubeUrl !== undefined
          ? { youtubeUrl: body.youtubeUrl ? String(body.youtubeUrl).trim() : null }
          : {}),
        ...(body?.imageUrl !== undefined
          ? { imageUrl: body.imageUrl ? String(body.imageUrl).trim() : null }
          : {}),
        ...(body?.aspectRatio !== undefined
          ? {
              aspectRatio: ALLOWED_RATIOS.has(body.aspectRatio)
                ? String(body.aspectRatio)
                : '16:9',
            }
          : {}),
        ...(body?.scriptText !== undefined
          ? { scriptText: body.scriptText ? String(body.scriptText).trim() : null }
          : {}),
        ...(body?.location !== undefined
          ? { location: body.location ? String(body.location).trim() : null }
          : {}),
        ...(body?.taggedPeople !== undefined
          ? { taggedPeople: normalizeTaggedPeople(body.taggedPeople) }
          : {}),
        ...(body?.accentTag !== undefined
          ? { accentTag: String(body.accentTag).trim() }
          : {}),
        ...(body?.sortOrder !== undefined
          ? { sortOrder: Number.isFinite(Number(body.sortOrder)) ? Number(body.sortOrder) : 0 }
          : {}),
      },
    });

    return NextResponse.json({ item });
  } catch (err) {
    console.error('PATCH /api/art-for-you/[id] failed:', err);
    return NextResponse.json({ error: 'Failed to update Art4U item.' }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    await prisma.artForYouItem.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('DELETE /api/art-for-you/[id] failed:', err);
    return NextResponse.json({ error: 'Failed to delete Art4U item.' }, { status: 500 });
  }
}
