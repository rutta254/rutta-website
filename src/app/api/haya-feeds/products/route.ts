import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getIsAdmin } from '@/lib/isAdmin';

export const dynamic = 'force-dynamic';

const MAX_PRICE = 10_000_000;
const MAX_IMAGE_CHARS = 3_000_000;

function optionalNumber(value: unknown): number | null {
  if (value === undefined || value === null || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function optionalProtein(value: unknown): number | null {
  const n = optionalNumber(value);
  if (n === null) return null;
  return n >= 0 && n <= 100 ? n : null;
}

// Accept only https links or uploaded pictures; anything else is dropped.
function cleanImageUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const url = value.trim();
  if (!url || url.length > MAX_IMAGE_CHARS) return null;
  if (url.startsWith('https://') || url.startsWith('data:image/')) return url;
  return null;
}

function clean(value: unknown, max: number): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

// Public: everyone can see the catalogue.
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

// Admin only: add a product.
export async function POST(req: NextRequest) {
  const { isAdmin } = await getIsAdmin();
  if (!isAdmin) {
    return NextResponse.json({ error: 'Unauthorized: Admin access required' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const name = clean(body.name, 120);
    const animalType = clean(body.animalType, 60);
    const description = clean(body.description, 2000);
    const pricePerBag = Math.floor(Number(body.pricePerBag));
    const bagSizeKg = Math.floor(Number(body.bagSizeKg ?? 70));
    const proteinPct = optionalProtein(body.proteinPct);
    const imageUrl = cleanImageUrl(body.imageUrl);
    const inStock = body.inStock === undefined ? true : Boolean(body.inStock);
    const sortOrder =
      body.sortOrder !== undefined && Number.isFinite(Number(body.sortOrder))
        ? Math.min(100000, Math.max(0, Math.floor(Number(body.sortOrder))))
        : 0;

    if (
      !name ||
      !animalType ||
      !description ||
      !Number.isFinite(pricePerBag) ||
      pricePerBag <= 0 ||
      pricePerBag > MAX_PRICE ||
      !Number.isFinite(bagSizeKg) ||
      bagSizeKg <= 0 ||
      bagSizeKg > 1000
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

// Admin only: edit a product.
export async function PATCH(req: NextRequest) {
  const { isAdmin } = await getIsAdmin();
  if (!isAdmin) {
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

    const name = clean(body.name, 120);
    if (name) data.name = name;

    const animalType = clean(body.animalType, 60);
    if (animalType) data.animalType = animalType;

    const description = clean(body.description, 2000);
    if (description) data.description = description;

    if (body.pricePerBag !== undefined) {
      const price = Math.floor(Number(body.pricePerBag));
      if (Number.isFinite(price) && price > 0 && price <= MAX_PRICE) data.pricePerBag = price;
    }
    if (body.bagSizeKg !== undefined) {
      const size = Math.floor(Number(body.bagSizeKg));
      if (Number.isFinite(size) && size > 0 && size <= 1000) data.bagSizeKg = size;
    }
    if (body.proteinPct !== undefined) data.proteinPct = optionalProtein(body.proteinPct);
    if (body.imageUrl !== undefined) data.imageUrl = cleanImageUrl(body.imageUrl);
    if (body.inStock !== undefined) data.inStock = Boolean(body.inStock);
    if (body.sortOrder !== undefined && Number.isFinite(Number(body.sortOrder))) {
      data.sortOrder = Math.min(100000, Math.max(0, Math.floor(Number(body.sortOrder))));
    }

    const product = await prisma.feedProduct.update({ where: { id }, data });
    return NextResponse.json({ product });
  } catch (error) {
    console.error('PATCH /api/haya-feeds/products error:', error);
    return NextResponse.json({ error: 'Failed to update product' }, { status: 500 });
  }
}

// Admin only: delete a product.
export async function DELETE(req: NextRequest) {
  const { isAdmin } = await getIsAdmin();
  if (!isAdmin) {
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