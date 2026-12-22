import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getIsAdmin } from '@/lib/isAdmin';

export const dynamic = 'force-dynamic';

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function clean(value: unknown, max: number): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

// Only https links are accepted; anything else is dropped.
function cleanUrl(value: unknown): string {
  if (typeof value !== 'string') return '';
  const url = value.trim().slice(0, 2000);
  return url.startsWith('https://') ? url : '';
}

// Signed-in members can browse the movies (the site's login rule covers this route).
export async function GET(req: NextRequest) {
  try {
    const slug = req.nextUrl.searchParams.get('slug');

    if (slug) {
      const movie = await prisma.cloudMoMovie.findUnique({ where: { slug } });
      if (!movie) {
        return NextResponse.json({ error: 'Movie not found' }, { status: 404 });
      }
      return NextResponse.json({ movie });
    }

    const movies = await prisma.cloudMoMovie.findMany({
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json({ movies });
  } catch (err) {
    console.error('GET /api/cloudmo/movies error:', err);
    return NextResponse.json({ error: 'Failed to load movies' }, { status: 500 });
  }
}

// Admin only: add or update a movie (matched by slug).
export async function POST(req: NextRequest) {
  try {
    const { isAdmin } = await getIsAdmin();
    if (!isAdmin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
    }

    const slug = clean(body.slug, 80).toLowerCase();
    const title = clean(body.title, 150);
    const teraboxUrl = cleanUrl(body.teraboxUrl);

    if (!slug || !SLUG_PATTERN.test(slug) || !title || !teraboxUrl) {
      return NextResponse.json(
        {
          error:
            'A slug (lowercase letters, numbers and dashes), a title, and a teraboxUrl starting with https:// are required',
        },
        { status: 400 }
      );
    }

    const yearInput = Math.round(Number(body.year));
    const year =
      Number.isFinite(yearInput) && yearInput >= 1888 && yearInput <= new Date().getFullYear() + 2
        ? yearInput
        : new Date().getFullYear();

    const tags = Array.isArray(body.tags)
      ? body.tags
          .map((t: unknown) => clean(t, 40))
          .filter(Boolean)
          .slice(0, 20)
      : [];

    const data = {
      title,
      year,
      genre: clean(body.genre, 60) || 'General',
      duration: clean(body.duration, 30) || '1h 30m',
      description: clean(body.description, 3000),
      posterUrl: cleanUrl(body.posterUrl),
      streamUrl: cleanUrl(body.streamUrl) || null,
      teraboxUrl,
      tags,
    };

    const movie = await prisma.cloudMoMovie.upsert({
      where: { slug },
      update: data,
      create: { slug, ...data },
    });

    return NextResponse.json({ movie }, { status: 201 });
  } catch (err) {
    console.error('POST /api/cloudmo/movies error:', err);
    return NextResponse.json({ error: 'Failed to save movie' }, { status: 500 });
  }
}

// Admin only: remove a movie, with its saved and progress records.
export async function DELETE(req: NextRequest) {
  try {
    const { isAdmin } = await getIsAdmin();
    if (!isAdmin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const slug = req.nextUrl.searchParams.get('slug') ?? '';
    const movie = await prisma.cloudMoMovie.findUnique({ where: { slug } });
    if (!movie) {
      return NextResponse.json({ error: 'Movie not found' }, { status: 404 });
    }

    await prisma.$transaction([
      prisma.watchProgress.deleteMany({ where: { movieId: movie.id } }),
      prisma.movieBookmark.deleteMany({ where: { movieId: movie.id } }),
      prisma.cloudMoMovie.delete({ where: { id: movie.id } }),
    ]);

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('DELETE /api/cloudmo/movies error:', err);
    return NextResponse.json({ error: 'Failed to delete movie' }, { status: 500 });
  }
}