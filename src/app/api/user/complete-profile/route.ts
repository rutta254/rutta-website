import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import bcrypt from 'bcryptjs';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { SITE_SECTIONS } from '@/lib/sections';
import { notifyAccessRequest } from '@/lib/notify-access';

export const dynamic = 'force-dynamic';

const VALID = new Set<string>(SITE_SECTIONS.map((s) => s.key));

function clean(value: unknown, max: number): string | null {
  if (typeof value !== 'string') return null;
  return value.trim().slice(0, max) || null;
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json().catch(() => null);
    const { phone, company, country, userType, password, reason, sections } = body ?? {};

    const current = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { email: true, role: true, passwordHash: true, profileComplete: true },
    });
    if (!current) return NextResponse.json({ error: 'Account not found.' }, { status: 404 });
    if (current.profileComplete || current.role === 'ADMIN') {
      return NextResponse.json({ error: 'Your profile is already complete.' }, { status: 400 });
    }

    const requested: string[] = Array.isArray(sections)
      ? sections.filter((k: unknown): k is string => typeof k === 'string' && VALID.has(k))
      : [];
    const inquiry = clean(reason, 1000);
    if (!requested.length || !inquiry) {
      return NextResponse.json({ error: 'Choose a section and write your inquiry.' }, { status: 400 });
    }

    let passwordHash: string | undefined;
    if (typeof password === 'string' && password.length > 0) {
      if (current.passwordHash) {
        return NextResponse.json({ error: 'You already have a password. Leave it blank.' }, { status: 400 });
      }
      if (password.length < 8 || Buffer.byteLength(password, 'utf8') > 72) {
        return NextResponse.json({ error: 'Password must be between 8 and 72 characters.' }, { status: 400 });
      }
      passwordHash = await bcrypt.hash(password, 12);
    }

    await prisma.user.update({
      where: { id: session.user.id },
      data: {
        phone: clean(phone, 40),
        company: clean(company, 120),
        country: clean(country, 80),
        role: userType === 'STUDENT' ? 'STUDENT' : 'CLIENT',
        profileComplete: true,
        accessStatus: 'PENDING',
        accessReason: inquiry,
        requestedSections: requested,
        allowedSections: [],
        ...(passwordHash ? { passwordHash } : {}),
      },
    });

    await notifyAccessRequest(current.email, inquiry, requested);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Profile update error:', error);
    return NextResponse.json({ error: 'Failed to send your request.' }, { status: 500 });
  }
}