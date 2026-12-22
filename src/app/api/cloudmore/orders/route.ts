import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { prisma } from '@/lib/prisma';
import { getIsAdmin } from '@/lib/isAdmin';

export const dynamic = 'force-dynamic';

function clean(value: unknown, max: number): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

// Admin only: the order list contains customers' names and contact details.
export async function GET() {
  try {
    const { isAdmin } = await getIsAdmin();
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

// Public: anyone can place an order.
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const productId = clean(body.productId, 100);
    const quantity = Math.min(500, Math.max(1, Math.floor(Number(body.quantity) || 1)));
    const buyerName = clean(body.buyerName, 100);
    const buyerContact = clean(body.buyerContact, 100);
    const notes = clean(body.notes, 500) || null;

    if (!productId || !buyerName || !buyerContact) {
      return NextResponse.json(
        { error: 'Product, buyer name, and contact are required' },
        { status: 400 }
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      // Take the stock in one step: the database only subtracts if enough is left,
      // so two customers can never both get the last item.
      const taken = await tx.cloudMoreProduct.updateMany({
        where: { id: productId, itemsRemaining: { gte: quantity } },
        data: { itemsRemaining: { decrement: quantity } },
      });

      const product = await tx.cloudMoreProduct.findUnique({ where: { id: productId } });
      if (!product) {
        return { error: 'Product not found', status: 404 as const };
      }
      if (taken.count === 0) {
        return {
          error: `Only ${product.itemsRemaining} item(s) remaining`,
          status: 400 as const,
        };
      }

      const orderCode = `CM-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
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

      return { order, updatedProduct: product, status: 201 as const };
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