import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import bcrypt from 'bcryptjs';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

function clean(value: unknown, max: number): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim().slice(0, max);
  return trimmed === '' ? null : trimmed;
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
    }

    const { phone, company, country, userType, password } = body as Record<string, unknown>;

    // Read the current account from the database, not from the session.
    const current = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { role: true, passwordHash: true },
    });
    if (!current) {
      return NextResponse.json({ error: 'Account not found.' }, { status: 404 });
    }

    // A password can only be set here the first time.
    // Changing an existing password has to happen in Settings.
    let passwordHash: string | undefined;
    if (typeof password === 'string' && password.length > 0) {
      if (current.passwordHash) {
        return NextResponse.json(
          { error: 'You already have a password. Change it in Settings.' },
          { status: 400 }
        );
      }
      // bcrypt only reads the first 72 bytes, so that is the limit.
      if (password.length < 8 || Buffer.byteLength(password, 'utf8') > 72) {
        return NextResponse.json(
          { error: 'Password must be between 8 and 72 characters.' },
          { status: 400 }
        );
      }
      passwordHash = await bcrypt.hash(password, 12);
    }

    // Admins keep their role. Everyone else is a client or a student.
    const role =
      current.role === 'ADMIN' ? 'ADMIN' : userType === 'STUDENT' ? 'STUDENT' : 'CLIENT';

    await prisma.user.update({
      where: { id: session.user.id },
      data: {
        phone: clean(phone, 40),
        company: clean(company, 120),
        country: clean(country, 80),
        role,
        profileComplete: true,
        ...(passwordHash ? { passwordHash } : {}),
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Profile update error:', error);
    return NextResponse.json({ error: 'Failed to update profile' }, { status: 500 });
  }
}