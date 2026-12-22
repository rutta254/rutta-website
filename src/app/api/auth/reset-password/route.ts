import { NextResponse } from 'next/server';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

const ADMIN_EMAIL = 'the_subsaharan@proton.me';

// Best-effort limit per IP address: 10 attempts every 10 minutes.
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 10;
const hits = new Map<string, { count: number; resetAt: number }>();

function tooMany(ip: string) {
  const now = Date.now();

  if (hits.size > 5000) {
    for (const [key, entry] of hits) if (entry.resetAt < now) hits.delete(key);
  }

  const entry = hits.get(ip);
  if (!entry || entry.resetAt < now) {
    hits.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return false;
  }
  entry.count += 1;
  return entry.count > MAX_PER_WINDOW;
}

const INVALID_LINK = 'Invalid or expired link.';

export async function POST(req: Request) {
  try {
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
    if (tooMany(ip)) {
      return NextResponse.json(
        { error: 'Too many attempts. Please wait a few minutes and try again.' },
        { status: 429 }
      );
    }

    const body = await req.json().catch(() => null);
    const email = body?.email;
    const token = body?.token;
    const password = body?.password;

    const normalized = typeof email === 'string' ? email.trim().toLowerCase() : '';

    if (!normalized || normalized.length > 254 || typeof token !== 'string' || !token || token.length > 200) {
      return NextResponse.json({ error: INVALID_LINK }, { status: 400 });
    }

    // bcrypt only reads the first 72 bytes, so that is the limit (counted in bytes, not characters).
    if (
      typeof password !== 'string' ||
      password.length < 8 ||
      Buffer.byteLength(password, 'utf8') > 72
    ) {
      return NextResponse.json(
        { error: 'Password must be between 8 and 72 characters.' },
        { status: 400 }
      );
    }

    if (normalized === ADMIN_EMAIL) {
      return NextResponse.json({ error: INVALID_LINK }, { status: 400 });
    }

    const user = await prisma.user.findFirst({
      where: { email: { equals: normalized, mode: 'insensitive' } },
    });
    if (!user || user.role === 'ADMIN' || user.username === 'RG000') {
      return NextResponse.json({ error: INVALID_LINK }, { status: 400 });
    }

    const identifier = `reset:${normalized}`;
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

    // Use up the link in one database step. Only the request that actually deletes it
    // may continue, so a link can never work twice, even for two requests at the same instant.
    const used = await prisma.verificationToken.deleteMany({
      where: { identifier, token: tokenHash, expires: { gt: new Date() } },
    });
    if (used.count !== 1) {
      return NextResponse.json({ error: INVALID_LINK }, { status: 400 });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash },
    });

    // Remove any other reset links for this address.
    await prisma.verificationToken.deleteMany({ where: { identifier } });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Reset password error:', error);
    return NextResponse.json({ error: 'Something went wrong.' }, { status: 500 });
  }
}