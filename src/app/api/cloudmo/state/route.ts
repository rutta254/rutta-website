import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { prisma } from '@/lib/prisma';

async function getCurrentUserId() {
  const session = await getServerSession();
  const email = session?.user?.email;
  if (!email) return null;
  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });
  return user?.id ?? null;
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
  const userId = await getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ error: 'Sign in required to sync state' }, { status: 401 });
  }

  const body = await req.json();
  const { slug, currentTime, duration, toggleBookmark } = body;

  const movie = await prisma.cloudMoMovie.findUnique({ where: { slug } });
  if (!movie) {
    return NextResponse.json({ error: 'Movie not found' }, { status: 404 });
  }

  if (typeof currentTime === 'number' && typeof duration === 'number') {
    await prisma.watchProgress.upsert({
      where: { userId_movieId: { userId, movieId: movie.id } },
      update: { currentTime, duration },
      create: { userId, movieId: movie.id, currentTime, duration },
    });
  }

  let bookmarked: boolean | undefined;
  if (toggleBookmark) {
    const existing = await prisma.movieBookmark.findUnique({
      where: { userId_movieId: { userId, movieId: movie.id } },
    });
    if (existing) {
      await prisma.movieBookmark.delete({ where: { id: existing.id } });
      bookmarked = false;
    } else {
      await prisma.movieBookmark.create({ data: { userId, movieId: movie.id } });
      bookmarked = true;
    }
  }

  return NextResponse.json({ ok: true, bookmarked });
}