import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    const role = (session?.user as { role?: string } | undefined)?.role;
    const email = session?.user?.email?.trim().toLowerCase();
    const isAdmin = Boolean(
      session && (role === 'ADMIN' || email === 'the_subsaharan@proton.me')
    );

    if (!isAdmin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const orders = await prisma.cloudMoreOrder.findMany({
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json({ orders });
  } catch (error) {
    console.error('GET /api/cloudmore/orders error:', error);
    return NextResponse.json({ error: 'Failed to fetch orders' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const productId = String(body.productId ?? '').trim();
    const quantity = Math.max(1, Number(body.quantity) || 1);
    const buyerName = String(body.buyerName ?? '').trim();
    const buyerContact = String(body.buyerContact ?? '').trim();
    const notes = body.notes ? String(body.notes).trim() : null;

    if (!productId || !buyerName || !buyerContact) {
      return NextResponse.json(
        { error: 'Product, buyer name, and contact are required' },
        { status: 400 }
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      const product = await tx.cloudMoreProduct.findUnique({ where: { id: productId } });
      if (!product) {
        return { error: 'Product not found', status: 404 as const };
      }
      if (product.itemsRemaining < quantity) {
        return {
          error: `Only ${product.itemsRemaining} item(s) remaining`,
          status: 400 as const,
        };
      }

      const updatedProduct = await tx.cloudMoreProduct.update({
        where: { id: productId },
        data: { itemsRemaining: product.itemsRemaining - quantity },
      });

      const orderCode = `CM-${Math.floor(100000 + Math.random() * 900000)}`;
      const order = await tx.cloudMoreOrder.create({
        data: {
          orderCode,
          productId: product.id,
          productTitle: product.title,
          unitPrice: product.price,
          quantity,
          totalPrice: product.price * quantity,
          buyerName,
          buyerContact,
          notes,
        },
      });

      return { order, updatedProduct, status: 201 as const };
    });

    if ('error' in result) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    return NextResponse.json(
      { order: result.order, product: result.updatedProduct },
      { status: 201 }
    );
  } catch (error) {
    console.error('POST /api/cloudmore/orders error:', error);
    return NextResponse.json({ error: 'Failed to place order' }, { status: 500 });
  }
}