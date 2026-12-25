import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { SITE_SECTIONS } from '@/lib/sections';

const VALID_KEYS = new Set<string>(SITE_SECTIONS.map((s) => s.key));

export async function PATCH(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const userId = body?.userId;
  const allowedSections: unknown = body?.allowedSections;
  if (typeof userId !== 'string' || !userId || !Array.isArray(allowedSections)) {
    return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
  }

  const clean = allowedSections.filter(
    (k): k is string => typeof k === 'string' && VALID_KEYS.has(k)
  );

  const updated = await prisma.user.update({
    where: { id: userId },
    data: { allowedSections: clean },
    select: { id: true, requestedSections: true, allowedSections: true },
  });

  return NextResponse.json({ user: updated });
}