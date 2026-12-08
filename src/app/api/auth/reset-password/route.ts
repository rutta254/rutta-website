import { NextResponse } from 'next/server';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';

const ADMIN_EMAIL = 'the_subsaharan@proton.me';

export async function POST(req: Request) {
  try {
    const { email, token, password } = await req.json();

    const normalized =
      typeof email === 'string' ? email.trim().toLowerCase() : '';

    if (
      !normalized ||
      typeof token !== 'string' ||
      !token ||
      typeof password !== 'string' ||
      password.length < 8 ||
      password.length > 72
    ) {
      return NextResponse.json(
        { error: 'Password must be between 8 and 72 characters.' },
        { status: 400 }
      );
    }

    if (normalized === ADMIN_EMAIL) {
      return NextResponse.json({ error: 'Invalid or expired link.' }, { status: 400 });
    }

    const identifier = `reset:${normalized}`;
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

    const record = await prisma.verificationToken.findFirst({
      where: { identifier, token: tokenHash },
    });

    if (!record || record.expires < new Date()) {
      return NextResponse.json({ error: 'Invalid or expired link.' }, { status: 400 });
    }

    const user = await prisma.user.findFirst({
      where: { email: { equals: normalized, mode: 'insensitive' } },
    });
    if (!user || user.role === 'ADMIN' || user.username === 'RG000') {
      return NextResponse.json({ error: 'Invalid or expired link.' }, { status: 400 });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash },
    });

    // The link works only once
    await prisma.verificationToken.deleteMany({ where: { identifier } });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Reset password error:', error);
    return NextResponse.json({ error: 'Something went wrong.' }, { status: 500 });
  }
}