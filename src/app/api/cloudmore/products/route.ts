import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getIsAdmin } from '@/lib/isAdmin';

export const dynamic = 'force-dynamic';

const MAX_PRICE = 10_000_000;
const MAX_STOCK = 100_000;
const MAX_IMAGE_CHARS = 3_000_000;
const MAX_IMAGES = 8;

function clean(value: unknown, max: number): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

// Accept only https links or uploaded pictures; anything else is dropped.
function cleanImageUrl(value: unknown): string {
  if (typeof value !== 'string') return '';
  const url = value.trim();
  if (!url || url.length > MAX_IMAGE_CHARS) return '';
  if (url.startsWith('https://') || url.startsWith('data:image/')) return url;
  return '';
}

function wholeNumber(value: unknown): number | null {
  const n = Number(value);
  return Number.isFinite(n) ? Math.round(n) : null;
}

function normalizeImageGallery(
  rawImageUrls: unknown,
  rawImageUrl: unknown
): { imageUrl: string; imageUrls: string[] } {
  const arrayUrls = Array.isArray(rawImageUrls)
    ? rawImageUrls.map(cleanImageUrl).filter(Boolean)
    : [];

  const singleUrl = cleanImageUrl(rawImageUrl);

  const merged = Array.from(new Set([...arrayUrls, ...(singleUrl ? [singleUrl] : [])]));

  const primary = singleUrl || merged[0] || '';
  const orderedGallery = primary ? Array.from(new Set([primary, ...merged])) : merged;

  return {
    imageUrl: primary,
    imageUrls: orderedGallery.slice(0, MAX_IMAGES),
  };
}

// Public: everyone can see the store.
export async function GET() {
  try {
    const products = await prisma.cloudMoreProduct.findMany({
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
    });
    return NextResponse.json({ products });
  } catch (error) {
    console.error('GET /api/cloudmore/products error:', error);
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
    const title = clean(body.title, 150);
    const price = wholeNumber(body.price);
    const category = clean(body.category, 60) || 'Apparel';
    const subCategory = clean(body.subCategory, 60) || null;
    const sortOrderInput = wholeNumber(body.sortOrder);
    const sortOrder = sortOrderInput === null ? 0 : Math.min(100000, Math.max(0, sortOrderInput));
    const description = clean(body.description, 3000);
    const { imageUrl, imageUrls } = normalizeImageGallery(body.imageUrls, body.imageUrl);
    const stockInput = wholeNumber(body.itemsRemaining ?? body.stock ?? 0);
    const itemsRemaining = Math.min(MAX_STOCK, Math.max(0, stockInput ?? 0));
    const minOrder = clean(body.minOrder, 40) || '1 pc';

    if (!title || price === null || price <= 0 || price > MAX_PRICE || !description) {
      return NextResponse.json(
        { error: 'Title, valid price, and description are required' },
        { status: 400 }
      );
    }

    const product = await prisma.cloudMoreProduct.create({
      data: {
        title,
        price,
        category,
        subCategory,
        sortOrder,
        description,
        imageUrl,
        imageUrls,
        itemsRemaining,
        minOrder,
      },
    });

    return NextResponse.json({ product }, { status: 201 });
  } catch (error) {
    console.error('POST /api/cloudmore/products error:', error);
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
      title?: string;
      price?: number;
      category?: string;
      subCategory?: string | null;
      sortOrder?: number;
      description?: string;
      imageUrl?: string;
      imageUrls?: string[];
      itemsRemaining?: number;
      minOrder?: string;
    } = {};

    const title = clean(body.title, 150);
    if (title) data.title = title;

    if (body.price !== undefined) {
      const price = wholeNumber(body.price);
      if (price !== null && price > 0 && price <= MAX_PRICE) data.price = price;
    }

    const category = clean(body.category, 60);
    if (category) data.category = category;

    if (body.subCategory !== undefined) {
      data.subCategory = clean(body.subCategory, 60) || null;
    }

    if (body.sortOrder !== undefined) {
      const order = wholeNumber(body.sortOrder);
      if (order !== null) data.sortOrder = Math.min(100000, Math.max(0, order));
    }

    const description = clean(body.description, 3000);
    if (description) data.description = description;

    if (body.imageUrls !== undefined || typeof body.imageUrl === 'string') {
      const normalized = normalizeImageGallery(body.imageUrls, body.imageUrl);
      data.imageUrl = normalized.imageUrl;
      data.imageUrls = normalized.imageUrls;
    }

    const stockInput = body.itemsRemaining ?? body.stock;
    if (stockInput !== undefined) {
      const stock = wholeNumber(stockInput);
      if (stock !== null) data.itemsRemaining = Math.min(MAX_STOCK, Math.max(0, stock));
    }

    const minOrder = clean(body.minOrder, 40);
    if (minOrder) data.minOrder = minOrder;

    const product = await prisma.cloudMoreProduct.update({
      where: { id },
      data,
    });

    return NextResponse.json({ product });
  } catch (error) {
    console.error('PATCH /api/cloudmore/products error:', error);
    return NextResponse.json({ error: 'Failed to update product' }, { status: 500 });
  }
}

// Admin only: delete a product (only if it has no orders).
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

    // Deleting a product would also delete its orders, so refuse and explain.
    const orderCount = await prisma.cloudMoreOrder.count({ where: { productId: id } });
    if (orderCount > 0) {
      return NextResponse.json(
        {
          error: `This product has ${orderCount} order(s). Deleting it would erase them. Set its stock to 0 instead.`,
        },
        { status: 409 }
      );
    }

    await prisma.cloudMoreProduct.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('DELETE /api/cloudmore/products error:', error);
    return NextResponse.json({ error: 'Failed to delete product' }, { status: 500 });
  }
}