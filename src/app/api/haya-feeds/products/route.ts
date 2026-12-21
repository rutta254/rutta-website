import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

async function isAdminRequest() {
  const session = await getServerSession(authOptions);
  const role = (session?.user as { role?: string } | undefined)?.role;
  const email = session?.user?.email?.trim().toLowerCase();
  return Boolean(
    session && (role === 'ADMIN' || email === 'the_subsaharan@proton.me')
  );
}

function optionalNumber(value: unknown): number | null {
  if (value === undefined || value === null || value === '') return null;
  const n = Number(value);
  return Number.isNaN(n) ? null : n;
}

export async function GET() {
  try {
    const products = await prisma.feedProduct.findMany({
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
    });
    return NextResponse.json({ products });
  } catch (error) {
    console.error('GET /api/haya-feeds/products error:', error);
    return NextResponse.json({ error: 'Failed to load products' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  if (!(await isAdminRequest())) {
    return NextResponse.json({ error: 'Unauthorized: Admin access required' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const name = String(body.name ?? '').trim();
    const animalType = String(body.animalType ?? '').trim();
    const description = String(body.description ?? '').trim();
    const pricePerBag = Math.floor(Number(body.pricePerBag));
    const bagSizeKg = Math.floor(Number(body.bagSizeKg ?? 70));
    const proteinPct = optionalNumber(body.proteinPct);
    const imageUrl = body.imageUrl ? String(body.imageUrl).trim() : null;
    const inStock = body.inStock === undefined ? true : Boolean(body.inStock);
    const sortOrder =
      body.sortOrder !== undefined && !Number.isNaN(Number(body.sortOrder))
        ? Math.max(0, Math.floor(Number(body.sortOrder)))
        : 0;

    if (
      !name ||
      !animalType ||
      !description ||
      Number.isNaN(pricePerBag) ||
      pricePerBag <= 0 ||
      Number.isNaN(bagSizeKg) ||
      bagSizeKg <= 0
    ) {
      return NextResponse.json(
        { error: 'Name, animal type, description, price and bag size are required' },
        { status: 400 }
      );
    }

    const product = await prisma.feedProduct.create({
      data: {
        name,
        animalType,
        description,
        pricePerBag,
        bagSizeKg,
        proteinPct,
        imageUrl,
        inStock,
        sortOrder,
      },
    });

    return NextResponse.json({ product }, { status: 201 });
  } catch (error) {
    console.error('POST /api/haya-feeds/products error:', error);
    return NextResponse.json({ error: 'Failed to create product' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  if (!(await isAdminRequest())) {
    return NextResponse.json({ error: 'Unauthorized: Admin access required' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const id = String(body.id ?? '').trim();
    if (!id) {
      return NextResponse.json({ error: 'Product ID is required' }, { status: 400 });
    }

    const data: {
      name?: string;
      animalType?: string;
      description?: string;
      pricePerBag?: number;
      bagSizeKg?: number;
      proteinPct?: number | null;
      imageUrl?: string | null;
      inStock?: boolean;
      sortOrder?: number;
    } = {};

    if (typeof body.name === 'string' && body.name.trim()) data.name = body.name.trim();
    if (typeof body.animalType === 'string' && body.animalType.trim()) {
      data.animalType = body.animalType.trim();
    }
    if (typeof body.description === 'string' && body.description.trim()) {
      data.description = body.description.trim();
    }
    if (body.pricePerBag !== undefined && Number(body.pricePerBag) > 0) {
      data.pricePerBag = Math.floor(Number(body.pricePerBag));
    }
    if (body.bagSizeKg !== undefined && Number(body.bagSizeKg) > 0) {
      data.bagSizeKg = Math.floor(Number(body.bagSizeKg));
    }
    if (body.proteinPct !== undefined) data.proteinPct = optionalNumber(body.proteinPct);
    if (body.imageUrl !== undefined) {
      data.imageUrl = body.imageUrl ? String(body.imageUrl).trim() : null;
    }
    if (body.inStock !== undefined) data.inStock = Boolean(body.inStock);
    if (body.sortOrder !== undefined && !Number.isNaN(Number(body.sortOrder))) {
      data.sortOrder = Math.max(0, Math.floor(Number(body.sortOrder)));
    }

    const product = await prisma.feedProduct.update({ where: { id }, data });
    return NextResponse.json({ product });
  } catch (error) {
    console.error('PATCH /api/haya-feeds/products error:', error);
    return NextResponse.json({ error: 'Failed to update product' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  if (!(await isAdminRequest())) {
    return NextResponse.json({ error: 'Unauthorized: Admin access required' }, { status: 401 });
  }

  try {
    const id = req.nextUrl.searchParams.get('id')?.trim();
    if (!id) {
      return NextResponse.json({ error: 'Product ID is required' }, { status: 400 });
    }

    await prisma.feedProduct.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('DELETE /api/haya-feeds/products error:', error);
    return NextResponse.json({ error: 'Failed to delete product' }, { status: 500 });
  }
}