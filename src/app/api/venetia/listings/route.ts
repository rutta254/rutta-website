// src/app/api/venetia/listings/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { DEFAULT_VENETIA_LISTINGS } from '@/lib/venetiaCatalog';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const category = req.nextUrl.searchParams.get('category')?.trim();

  try {
    const count = await prisma.venetiaListing.count();
    if (count === 0) {
      await prisma.venetiaListing.createMany({
        data: DEFAULT_VENETIA_LISTINGS.map((item) => ({
          id: item.id,
          slug: item.slug,
          category: item.category,
          name: item.name,
          logo: item.logo,
          imageUrl: item.imageUrl ?? null,
          priceKes: item.priceKes,
          billing: item.billing,
          shortDesc: item.shortDesc,
          description: item.description,
          platforms: item.platforms,
          installSteps: item.installSteps,
          deliveryNote: item.deliveryNote,
        })),
        skipDuplicates: true,
      });
    }

    const listings = await prisma.venetiaListing.findMany({
      where: {
        active: true,
        ...(category ? { category } : {}),
      },
      orderBy: { createdAt: 'asc' },
    });

    return NextResponse.json({ listings });
  } catch {
    return NextResponse.json({ listings: [] }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const listing = await prisma.venetiaListing.upsert({
      where: { id: String(body.id) },
      update: {
        slug: String(body.slug),
        category: String(body.category),
        name: String(body.name),
        logo: String(body.logo || '⚡'),
        imageUrl: body.imageUrl ? String(body.imageUrl) : null,
        priceKes: Math.max(0, Number(body.priceKes) || 0),
        billing: String(body.billing || 'Seat'),
        shortDesc: String(body.shortDesc || ''),
        description: String(body.description || ''),
        platforms: Array.isArray(body.platforms) ? body.platforms : ['Web'],
        installSteps: Array.isArray(body.installSteps) ? body.installSteps : [],
        deliveryNote: String(body.deliveryNote || 'Delivered to WhatsApp, Telegram, or Email.'),
      },
      create: {
        id: String(body.id || `venetia-${Date.now()}`),
        slug: String(body.slug),
        category: String(body.category),
        name: String(body.name),
        logo: String(body.logo || '⚡'),
        imageUrl: body.imageUrl ? String(body.imageUrl) : null,
        priceKes: Math.max(0, Number(body.priceKes) || 0),
        billing: String(body.billing || 'Seat'),
        shortDesc: String(body.shortDesc || ''),
        description: String(body.description || ''),
        platforms: Array.isArray(body.platforms) ? body.platforms : ['Web'],
        installSteps: Array.isArray(body.installSteps) ? body.installSteps : [],
        deliveryNote: String(body.deliveryNote || 'Delivered to WhatsApp, Telegram, or Email.'),
      },
    });

    return NextResponse.json({ listing }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Failed to save listing.' }, { status: 500 });
  }
}
