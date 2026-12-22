import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import crypto from 'crypto';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

// Only these parts of the site are counted. Add a new section's first path segment here
// when you create one (for example 'art4u').
const TRACKED_SECTIONS = new Set([
  '', // home page
  'hub',
  'login',
  'onboarding',
  'settings',
  'forgot-password',
  'reset-password',
  'haya-feeds',
  'haya-structures',
  'meraki-ranch',
  'cloudmore-collections',
  'cloudmo',
  'mr-universe',
  'metaverse',
]);

const VISITOR_ID = /^[a-f0-9-]{36}$/i;

// Best-effort limit per IP address: 60 requests a minute.
const WINDOW_MS = 60 * 1000;
const MAX_PER_WINDOW = 60;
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

// Keep only the path: no query string, no #fragment, no tokens.
function cleanPath(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const path = value.split('?')[0].split('#')[0].slice(0, 100);
  if (!/^\/[a-zA-Z0-9\-_/]*$/.test(path)) return null;

  const first = path.split('/')[1] ?? '';
  if (!TRACKED_SECTIONS.has(first)) return null;

  return path.length > 1 && path.endsWith('/') ? path.slice(0, -1) : path;
}

export async function POST(req: Request) {
  try {
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
    if (tooMany(ip)) {
      return NextResponse.json({ ok: true });
    }

    const body = await req.json().catch(() => ({}));
    const type = body?.type === 'ping' ? 'ping' : 'view';
    const path = cleanPath(body?.path);

    const session = await getServerSession(authOptions);

    // Admin activity is not counted
    if (session?.user?.role === 'ADMIN') {
      return NextResponse.json({ ok: true });
    }

    const cookieStore = await cookies();
    let visitorId = cookieStore.get('rg_vid')?.value;
    let isNew = false;
    if (!visitorId || !VISITOR_ID.test(visitorId)) {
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

    if (type === 'view' && path) {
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