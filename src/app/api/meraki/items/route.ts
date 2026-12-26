import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getIsAdmin } from '@/lib/isAdmin';
import { CATEGORIES } from '@/lib/merakiRanchData';

export const dynamic = 'force-dynamic';

const text = (v: unknown, max: number) => String(v ?? '').trim().slice(0, max);
const link = (v: unknown) => (String(v ?? '').startsWith('https://') ? String(v) : '');
const list = (v: unknown) => (Array.isArray(v) ? v : []);

export async function GET() {
  return NextResponse.json({ items: await prisma.merakiItem.findMany() });
}

export async function POST(req: Request) {
  if (!(await getIsAdmin()).isAdmin) {
    return NextResponse.json({ error: 'Not allowed.' }, { status: 403 });
  }
  const b = await req.json().catch(() => null);
  const slug = text(b?.slug, 60);
  const category = CATEGORIES.find((c) => c.slug === slug);
  if (!category && slug !== 'ranch-cover') {
    return NextResponse.json({ error: 'Unknown category.' }, { status: 400 });
  }

  const data = {
    section: 'category',
    title: category?.title ?? 'Page background',
    tagline: text(b.tagline, 200),
    story: text(b.story, 3000),
    imageUrl: link(b.imageUrl) || null,
    galleryUrls: list(b.galleryUrls).slice(0, 6).map(link),
    varietyNames: list(b.varietyNames).slice(0, 6).map((v) => text(v, 80)),
    cycleSteps: list(b.cycleSteps).slice(0, 10).map((v) => text(v, 200)).filter(Boolean),
    unitLabel: text(b.unitLabel, 30) || 'unit',
    priceKes: Math.max(0, Math.round(Number(b.priceKes) || 0)),
    inStock: b.inStock !== false,
  };

  const item = await prisma.merakiItem.upsert({ where: { slug }, update: data, create: { slug, ...data } });
  return NextResponse.json({ item });
}