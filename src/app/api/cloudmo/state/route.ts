import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

// Longest value accepted for a time, in seconds (about 277 hours).
const MAX_SECONDS = 1_000_000;

async function getCurrentUserId(): Promise<string | null> {
  const session = await getServerSession(authOptions);
  const id = session?.user?.id;
  if (!id) return null;

  // Make sure the account still exists (for example, it was not deleted by an admin).
  const user = await prisma.user.findUnique({ where: { id }, select: { id: true } });
  return user?.id ?? null;
}

function cleanSeconds(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null;
  return Math.min(MAX_SECONDS, Math.max(0, value));
}

export async function GET() {
  const userId = await getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ authenticated: false, progress: {}, bookmarks: [] });
  }

  const [progressRows, bookmarkRows] = await Promise.all([
    prisma.watchProgress.findMany({
      where: { userId },
      include: { movie: { select: { slug: true } } },
    }),
    prisma.movieBookmark.findMany({
      where: { userId },
      include: { movie: { select: { slug: true } } },
    }),
  ]);

  const progress: Record<string, { currentTime: number; duration: number; updatedAt: number }> = {};
  for (const row of progressRows) {
    progress[row.movie.slug] = {
      currentTime: row.currentTime,
      duration: row.duration,
      updatedAt: row.updatedAt.getTime(),
    };
  }

  return NextResponse.json({
    authenticated: true,
    progress,
    bookmarks: bookmarkRows.map((b) => b.movie.slug),
  });
}

export async function POST(req: NextRequest) {
  try {
    const userId = await getCurrentUserId();
    if (!userId) {
      return NextResponse.json({ error: 'Sign in required to sync state' }, { status: 401 });
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
    }

    const slug = typeof body.slug === 'string' ? body.slug.trim().slice(0, 80) : '';
    if (!slug) {
      return NextResponse.json({ error: 'A movie slug is required.' }, { status: 400 });
    }

    const movie = await prisma.cloudMoMovie.findUnique({ where: { slug } });
    if (!movie) {
      return NextResponse.json({ error: 'Movie not found' }, { status: 404 });
    }

    const currentTime = cleanSeconds(body.currentTime);
    const duration = cleanSeconds(body.duration);

    if (currentTime !== null && duration !== null) {
      await prisma.watchProgress.upsert({
        where: { userId_movieId: { userId, movieId: movie.id } },
        update: { currentTime, duration },
        create: { userId, movieId: movie.id, currentTime, duration },
      });
    }

    let bookmarked: boolean | undefined;
    if (body.toggleBookmark) {
      // Try to remove it first; if nothing was removed, add it.
      const removed = await prisma.movieBookmark.deleteMany({
        where: { userId, movieId: movie.id },
      });

      if (removed.count > 0) {
        bookmarked = false;
      } else {
        await prisma.movieBookmark.upsert({
          where: { userId_movieId: { userId, movieId: movie.id } },
          update: {},
          create: { userId, movieId: movie.id },
        });
        bookmarked = true;
      }
    }

    return NextResponse.json({ ok: true, bookmarked });
  } catch (error) {
    console.error('POST /api/cloudmo/state error:', error);
    return NextResponse.json({ error: 'Failed to save state' }, { status: 500 });
  }
}