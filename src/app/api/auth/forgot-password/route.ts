import { NextResponse, after } from 'next/server';
import crypto from 'crypto';
import nodemailer from 'nodemailer';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

const ADMIN_EMAIL = 'the_subsaharan@proton.me';

// Best-effort limit per IP address: 5 requests every 10 minutes.
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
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

async function sendResetEmail(to: string, link: string) {
  const port = Number(process.env.EMAIL_SERVER_PORT || 465);
  const transport = nodemailer.createTransport({
    host: process.env.EMAIL_SERVER_HOST,
    port,
    secure: port === 465,
    auth: {
      user: process.env.EMAIL_SERVER_USER,
      pass: process.env.EMAIL_SERVER_PASSWORD,
    },
  });

  await transport.sendMail({
    to,
    from: process.env.EMAIL_FROM,
    subject: 'Reset your Rutta Group password',
    text: `Use this link to choose a new password (valid for 1 hour):\n\n${link}\n\nIf you did not ask for this, ignore this email.`,
    html: `<p>Use this link to choose a new password. It is valid for 1 hour.</p><p><a href="${link}">Reset my password</a></p><p>If you did not ask for this, ignore this email.</p>`,
  });
}

export async function POST(req: Request) {
  // Same answer in every case, so the response never reveals whether an account exists.
  const ok = () => NextResponse.json({ ok: true });

  try {
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
    if (tooMany(ip)) return ok();

    const body = await req.json().catch(() => null);
    const email = body?.email;
    const normalized = typeof email === 'string' ? email.trim().toLowerCase() : '';

    if (!normalized || normalized.length > 254 || !normalized.includes('@')) return ok();
    if (normalized === ADMIN_EMAIL) return ok();

    const user = await prisma.user.findFirst({
      where: { email: { equals: normalized, mode: 'insensitive' } },
    });
    if (!user || user.role === 'ADMIN' || user.username === 'RG000') return ok();

    const identifier = `reset:${normalized}`;

    // Do not send again if a link was issued in the last minute
    const recent = await prisma.verificationToken.findFirst({
      where: {
        identifier,
        expires: { gt: new Date(Date.now() + 59 * 60 * 1000) },
      },
    });
    if (recent) return ok();

    await prisma.verificationToken.deleteMany({ where: { identifier } });

    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

    await prisma.verificationToken.create({
      data: {
        identifier,
        token: tokenHash,
        expires: new Date(Date.now() + 60 * 60 * 1000),
      },
    });

    const baseUrl = process.env.NEXTAUTH_URL || 'http://localhost:3000';
    const link = `${baseUrl}/reset-password?token=${rawToken}&email=${encodeURIComponent(
      normalized
    )}`;

    // Send the email after the response has gone out, so the response time
    // is about the same for registered and unregistered addresses.
    after(async () => {
      try {
        await sendResetEmail(normalized, link);
      } catch (mailError) {
        console.error('Reset email failed:', mailError);
      }
    });

    return ok();
  } catch (error) {
    console.error('Forgot password error:', error);
    return ok();
  }
}