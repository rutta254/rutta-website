import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import crypto from 'crypto';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const type = body?.type === 'ping' ? 'ping' : 'view';
    const path = typeof body?.path === 'string' ? body.path.slice(0, 200) : '';

    const session = await getServerSession(authOptions);

    // Admin activity is not counted
    if (session?.user?.role === 'ADMIN') {
      return NextResponse.json({ ok: true });
    }

    const cookieStore = await cookies();
    let visitorId = cookieStore.get('rg_vid')?.value;
    let isNew = false;
    if (!visitorId || visitorId.length > 64) {
      visitorId = crypto.randomUUID();
      isNew = true;
    }

    // Mark signed-in members as seen (at most once a minute)
    if (session?.user?.id) {
      await prisma.user.updateMany({
        where: {
          id: session.user.id,
          OR: [
            { lastSeenAt: null },
            { lastSeenAt: { lt: new Date(Date.now() - 60 * 1000) } },
          ],
        },
        data: { lastSeenAt: new Date() },
      });
    }

    if (
      type === 'view' &&
      path.startsWith('/') &&
      !path.startsWith('/api') &&
      !path.startsWith('/admin')
    ) {
      // Ignore a repeat of the same page by the same visitor within 10 seconds
      const recent = await prisma.pageView.findFirst({
        where: {
          visitorId,
          path,
          createdAt: { gt: new Date(Date.now() - 10 * 1000) },
        },
        select: { id: true },
      });
      if (!recent) {
        await prisma.pageView.create({
          data: { path, visitorId, userId: session?.user?.id ?? null },
        });
      }
    }

    const res = NextResponse.json({ ok: true });
    if (isNew) {
      res.cookies.set('rg_vid', visitorId, {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        maxAge: 60 * 60 * 24 * 365,
        path: '/',
      });
    }
    return res;
  } catch (error) {
    console.error('Track error:', error);
    return NextResponse.json({ ok: true });
  }
}