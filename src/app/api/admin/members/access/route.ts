import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { prisma } from '@/lib/prisma';
import { SITE_SECTIONS } from '@/lib/sections';

const VALID_KEYS = new Set<string>(SITE_SECTIONS.map((s) => s.key));

export async function PATCH(req: NextRequest) {
  const session = await getServerSession();
  if (!session?.user || (session.user as { role?: string }).role !== 'ADMIN') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { userId, allowedSections } = await req.json();
  if (!userId || !Array.isArray(allowedSections)) {
    return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
  }

  const clean = allowedSections.filter((k) => typeof k === 'string' && VALID_KEYS.has(k));

  const updated = await prisma.user.update({
    where: { id: userId },
    data: { allowedSections: clean },
    select: { id: true, requestedSections: true, allowedSections: true },
  });

  return NextResponse.json({ user: updated });
}
