import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getIsAdmin } from '@/lib/isAdmin';
import { SITE_SECTIONS } from '@/lib/sections';

export const dynamic = 'force-dynamic';

const VALID = new Set<string>(SITE_SECTIONS.map((s) => s.key));
const forbidden = () => NextResponse.json({ error: 'Forbidden' }, { status: 403 });

export async function GET() {
  if (!(await getIsAdmin()).isAdmin) return forbidden();
  const members = await prisma.user.findMany({
    where: { role: { not: 'ADMIN' }, profileComplete: true },
    orderBy: { createdAt: 'desc' },
    select: {
      id: true, email: true, accessStatus: true, accessReason: true,
      requestedSections: true, allowedSections: true,
    },
  });
  return NextResponse.json({ members });
}

export async function PATCH(req: NextRequest) {
  if (!(await getIsAdmin()).isAdmin) return forbidden();

  const { userId, status, allowedSections } = (await req.json().catch(() => null)) ?? {};
  if (typeof userId !== 'string' || !['APPROVED', 'REJECTED'].includes(status) || !Array.isArray(allowedSections)) {
    return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
  }

  await prisma.user.update({
    where: { id: userId },
    data: {
      accessStatus: status,
      allowedSections:
        status === 'APPROVED'
          ? allowedSections.filter((k: unknown): k is string => typeof k === 'string' && VALID.has(k))
          : [],
    },
  });
  return NextResponse.json({ success: true });
}