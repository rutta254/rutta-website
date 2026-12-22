import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getIsAdmin } from '@/lib/isAdmin';

export const dynamic = 'force-dynamic';

// Public: list all items, or one item with ?slug=...
export async function GET(req: Request) {
  const slug = new URL(req.url).searchParams.get('slug');

  if (slug) {
    const item = await prisma.merakiItem.findUnique({ where: { slug } });
    if (!item) return NextResponse.json({ item: null }, { status: 404 });
    return NextResponse.json({ item });
  }

  const items = await prisma.merakiItem.findMany({
    orderBy: [{ sortOrder: 'asc' }, { title: 'asc' }],
  });
  return NextResponse.json({ items });
}

// Admin only: create or update an item (matched by slug).
export async function POST(req: Request) {
  const { isAdmin } = await getIsAdmin();
  if (!isAdmin) return NextResponse.json({ error: 'Not allowed.' }, { status: 403 });

  const b = await req.json().catch(() => null);
  const slug = String(b?.slug ?? '').trim().toLowerCase();
  if (!slug || !/^[a-z0-9-]+$/.test(slug)) {
    return NextResponse.json({ error: 'A valid slug is required.' }, { status: 400 });
  }

  const data = {
    section: b.section === 'utility' ? 'utility' : 'category',
    title: String(b.title ?? '').trim() || slug,
    tagline: String(b.tagline ?? '').trim(),
    story: String(b.story ?? ''),
    imageUrl: b.imageUrl ? String(b.imageUrl) : null,
    galleryUrls: Array.isArray(b.galleryUrls) ? b.galleryUrls.map(String) : [],
    unitLabel: String(b.unitLabel ?? 'unit').trim() || 'unit',
    priceKes: Math.max(0, Math.round(Number(b.priceKes) || 0)),
    inStock: b.inStock !== false,
    sortOrder: Math.round(Number(b.sortOrder) || 0),
  };

  const item = await prisma.merakiItem.upsert({
    where: { slug },
    update: data,
    create: { slug, ...data },
  });
  return NextResponse.json({ item });
}

// Admin only: delete an item with ?slug=...
export async function DELETE(req: Request) {
  const { isAdmin } = await getIsAdmin();
  if (!isAdmin) return NextResponse.json({ error: 'Not allowed.' }, { status: 403 });

  const slug = new URL(req.url).searchParams.get('slug');
  if (!slug) return NextResponse.json({ error: 'Slug is required.' }, { status: 400 });

  await prisma.merakiItem.deleteMany({ where: { slug } });
  return NextResponse.json({ ok: true });
}