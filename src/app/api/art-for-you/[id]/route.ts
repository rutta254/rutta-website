import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const body = await req.json();

  const item = await prisma.artForYouItem.update({
    where: { id },
    data: {
      ...(body.title !== undefined ? { title: String(body.title).trim() } : {}),
      ...(body.kind !== undefined ? { kind: String(body.kind) } : {}),
      ...(body.role !== undefined ? { role: String(body.role).trim() } : {}),
      ...(body.year !== undefined ? { year: String(body.year).trim() } : {}),
      ...(body.summary !== undefined ? { summary: String(body.summary).trim() } : {}),
      ...(body.youtubeUrl !== undefined
        ? { youtubeUrl: body.youtubeUrl ? String(body.youtubeUrl).trim() : null }
        : {}),
      ...(body.imageUrl !== undefined
        ? { imageUrl: body.imageUrl ? String(body.imageUrl).trim() : null }
        : {}),
      ...(body.accentTag !== undefined ? { accentTag: String(body.accentTag).trim() } : {}),
      ...(body.sortOrder !== undefined ? { sortOrder: Number(body.sortOrder) || 0 } : {}),
    },
  });

  return NextResponse.json({ item });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  await prisma.artForYouItem.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
