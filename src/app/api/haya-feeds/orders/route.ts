import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { getIsAdmin } from '@/lib/isAdmin';
import { notifyFeedOrder } from '@/lib/notify-feed';

export const dynamic = 'force-dynamic';

const STATUSES = ['PENDING', 'CONFIRMED', 'PAID', 'DELIVERED', 'CANCELLED'];

function clean(value: unknown, max: number): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim().slice(0, max);
  return trimmed === '' ? null : trimmed;
}

// Admin only: the order list contains customers' names and contact details.
export async function GET() {
  try {
    const { isAdmin } = await getIsAdmin();
    if (!isAdmin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const orders = await prisma.feedOrder.findMany({
      orderBy: { createdAt: 'desc' },
      include: { items: true },
    });
    return NextResponse.json({ orders });
  } catch (error) {
    console.error('GET /api/haya-feeds/orders error:', error);
    return NextResponse.json({ error: 'Failed to fetch orders' }, { status: 500 });
  }
}

// Public: anyone can place an order.
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    const body = await req.json();

    const buyerName = clean(body.buyerName, 100);
    const buyerContact = clean(body.buyerContact, 100);
    const deliveryArea = clean(body.deliveryArea, 150);
    const notes = clean(body.notes, 500);

    if (!buyerName || !buyerContact) {
      return NextResponse.json(
        { error: 'Your name and contact are required.' },
        { status: 400 }
      );
    }

    const rawItems: unknown[] = Array.isArray(body.items) ? body.items : [];
    if (rawItems.length === 0 || rawItems.length > 20) {
      return NextResponse.json({ error: 'Your order is empty.' }, { status: 400 });
    }

    // Combine repeated products and validate quantities
    const wanted = new Map<string, number>();
    for (const raw of rawItems) {
      const item = raw as { productId?: unknown; quantity?: unknown };
      const productId =
        typeof item.productId === 'string' ? item.productId.trim() : '';
      const quantity = Math.floor(Number(item.quantity));
      if (!productId || !Number.isFinite(quantity) || quantity < 1 || quantity > 500) {
        return NextResponse.json({ error: 'Invalid order items.' }, { status: 400 });
      }
      wanted.set(productId, (wanted.get(productId) ?? 0) + quantity);
    }

    // Prices always come from the database, never from the browser
    const products = await prisma.feedProduct.findMany({
      where: { id: { in: Array.from(wanted.keys()) } },
    });

    if (products.length !== wanted.size) {
      return NextResponse.json(
        { error: 'Some products are no longer available.' },
        { status: 400 }
      );
    }

    const unavailable = products.find((p) => !p.inStock);
    if (unavailable) {
      return NextResponse.json(
        { error: `${unavailable.name} is currently out of stock.` },
        { status: 400 }
      );
    }

    const lines = products.map((p) => ({
      productId: p.id,
      productName: p.name,
      unitPrice: p.pricePerBag,
      quantity: wanted.get(p.id) ?? 1,
    }));

    const totalPrice = lines.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0);

    // Try a few times in case a random order code is already taken.
    let order = null;
    for (let attempt = 0; attempt < 5 && !order; attempt++) {
      const orderCode = `HF-${crypto.randomInt(100000, 1000000)}`;
      const taken = await prisma.feedOrder.findUnique({ where: { orderCode } });
      if (taken) continue;

      order = await prisma.feedOrder.create({
        data: {
          orderCode,
          userId: session?.user?.id ?? null,
          buyerName,
          buyerContact,
          deliveryArea,
          notes,
          totalPrice,
          items: { create: lines },
        },
        include: { items: true },
      });
    }

    if (!order) {
      return NextResponse.json({ error: 'Failed to place order' }, { status: 500 });
    }

    // The order is already saved. A failed email must not turn into an error for the customer.
    try {
      await notifyFeedOrder({
        orderCode: order.orderCode,
        buyerName: order.buyerName,
        buyerContact: order.buyerContact,
        deliveryArea: order.deliveryArea,
        notes: order.notes,
        totalPrice: order.totalPrice,
        items: order.items.map((i) => ({
          productName: i.productName,
          quantity: i.quantity,
          unitPrice: i.unitPrice,
        })),
      });
    } catch (mailError) {
      console.error('Feed order email failed (order was saved):', mailError);
    }

    return NextResponse.json(
      { order: { orderCode: order.orderCode, totalPrice: order.totalPrice } },
      { status: 201 }
    );
  } catch (error) {
    console.error('POST /api/haya-feeds/orders error:', error);
    return NextResponse.json({ error: 'Failed to place order' }, { status: 500 });
  }
}

// Admin only: change an order's status.
export async function PATCH(req: NextRequest) {
  try {
    const { isAdmin } = await getIsAdmin();
    if (!isAdmin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const id = String(body.id ?? '').trim();
    const status = String(body.status ?? '').trim();

    if (!id || !STATUSES.includes(status)) {
      return NextResponse.json({ error: 'Valid id and status are required' }, { status: 400 });
    }

    const order = await prisma.feedOrder.update({
      where: { id },
      data: { status },
    });
    return NextResponse.json({ order });
  } catch (error) {
    console.error('PATCH /api/haya-feeds/orders error:', error);
    return NextResponse.json({ error: 'Failed to update order' }, { status: 500 });
  }
}