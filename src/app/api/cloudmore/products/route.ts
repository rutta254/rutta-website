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

export async function GET() {
  try {
    const products = await prisma.cloudMoreProduct.findMany({
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json({ products });
  } catch (error) {
    console.error('GET /api/cloudmore/products error:', error);
    return NextResponse.json({ error: 'Failed to load products' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  if (!(await isAdminRequest())) {
    return NextResponse.json({ error: 'Unauthorized: Admin access required' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const title = String(body.title ?? '').trim();
    const price = Number(body.price);
    const category = String(body.category ?? 'Apparel').trim();
    const subCategory = body.subCategory ? String(body.subCategory).trim() : null;
    const description = String(body.description ?? '').trim();
    const imageUrl = body.imageUrl ? String(body.imageUrl).trim() : '';
    const itemsRemaining = Math.max(0, Number(body.itemsRemaining ?? 0));
    const minOrder = body.minOrder ? String(body.minOrder).trim() : '1 pc';

    if (!title || Number.isNaN(price) || price <= 0 || !description) {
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
        description,
        imageUrl,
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
      title?: string;
      price?: number;
      category?: string;
      subCategory?: string | null;
      description?: string;
      imageUrl?: string;
      itemsRemaining?: number;
      minOrder?: string;
    } = {};

    if (typeof body.title === 'string' && body.title.trim()) data.title = body.title.trim();
    if (body.price !== undefined && !Number.isNaN(Number(body.price)) && Number(body.price) > 0) {
      data.price = Number(body.price);
    }
    if (typeof body.category === 'string' && body.category.trim()) {
      data.category = body.category.trim();
    }
    if (body.subCategory !== undefined) {
      data.subCategory = body.subCategory ? String(body.subCategory).trim() : null;
    }
    if (typeof body.description === 'string' && body.description.trim()) {
      data.description = body.description.trim();
    }
    if (typeof body.imageUrl === 'string') {
      data.imageUrl = body.imageUrl.trim();
    }
    if (body.itemsRemaining !== undefined && !Number.isNaN(Number(body.itemsRemaining))) {
      data.itemsRemaining = Math.max(0, Number(body.itemsRemaining));
    }
    if (typeof body.minOrder === 'string' && body.minOrder.trim()) {
      data.minOrder = body.minOrder.trim();
    }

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

export async function DELETE(req: NextRequest) {
  if (!(await isAdminRequest())) {
    return NextResponse.json({ error: 'Unauthorized: Admin access required' }, { status: 401 });
  }

  try {
    const id = req.nextUrl.searchParams.get('id')?.trim();
    if (!id) {
      return NextResponse.json({ error: 'Product ID is required' }, { status: 400 });
    }

    await prisma.cloudMoreProduct.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('DELETE /api/cloudmore/products error:', error);
    return NextResponse.json({ error: 'Failed to delete product' }, { status: 500 });
  }
}