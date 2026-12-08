import { NextResponse } from 'next/server';
import crypto from 'crypto';
import nodemailer from 'nodemailer';
import { prisma } from '@/lib/prisma';

const ADMIN_EMAIL = 'the_subsaharan@proton.me';

export async function POST(req: Request) {
  try {
    const { email } = await req.json();
    const normalized =
      typeof email === 'string' ? email.trim().toLowerCase() : '';

    // Same answer whether or not the account exists
    const ok = NextResponse.json({ ok: true });
    if (!normalized) return ok;

    if (normalized === ADMIN_EMAIL) return ok;

    const user = await prisma.user.findFirst({
      where: { email: { equals: normalized, mode: 'insensitive' } },
    });
    if (!user || user.role === 'ADMIN' || user.username === 'RG000') return ok;

    const identifier = `reset:${normalized}`;

    // Do not send again if a link was issued in the last minute
    const recent = await prisma.verificationToken.findFirst({
      where: {
        identifier,
        expires: { gt: new Date(Date.now() + 59 * 60 * 1000) },
      },
    });
    if (recent) return ok;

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
      to: normalized,
      from: process.env.EMAIL_FROM,
      subject: 'Reset your Rutta Group password',
      text: `Use this link to choose a new password (valid for 1 hour):\n\n${link}\n\nIf you did not ask for this, ignore this email.`,
      html: `<p>Use this link to choose a new password. It is valid for 1 hour.</p><p><a href="${link}">Reset my password</a></p><p>If you did not ask for this, ignore this email.</p>`,
    });

    return ok;
  } catch (error) {
    console.error('Forgot password error:', error);
    return NextResponse.json({ ok: true });
  }
}