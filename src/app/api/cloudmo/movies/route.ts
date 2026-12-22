import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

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

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      slug,
      title,
      year,
      genre,
      duration,
      description,
      posterUrl,
      trailerUrl,
      streamUrl,
      teraboxUrl,
      tags,
    } = body;

    if (!slug || !title || !teraboxUrl) {
      return NextResponse.json(
        { error: 'slug, title, and teraboxUrl are required' },
        { status: 400 }
      );
    }

    const movie = await prisma.cloudMoMovie.upsert({
      where: { slug },
      update: {
        title,
        year: Number(year) || new Date().getFullYear(),
        genre: genre || 'General',
        duration: duration || '1h 30m',
        description: description || '',
        posterUrl: posterUrl || '',
        trailerUrl: trailerUrl || null,
        streamUrl: streamUrl || null,
        teraboxUrl,
        tags: Array.isArray(tags) ? tags : [],
      },
      create: {
        slug,
        title,
        year: Number(year) || new Date().getFullYear(),
        genre: genre || 'General',
        duration: duration || '1h 30m',
        description: description || '',
        posterUrl: posterUrl || '',
        trailerUrl: trailerUrl || null,
        streamUrl: streamUrl || null,
        teraboxUrl,
        tags: Array.isArray(tags) ? tags : [],
      },
    });

    return NextResponse.json({ movie }, { status: 201 });
  } catch (err) {
    console.error('POST /api/cloudmo/movies error:', err);
    return NextResponse.json({ error: 'Failed to save movie' }, { status: 500 });
  }
}