import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { notifyFeedOrder } from '@/lib/notify-feed';

const STATUSES = ['PENDING', 'CONFIRMED', 'DELIVERED', 'CANCELLED'];

async function isAdminRequest() {
  const session = await getServerSession(authOptions);
  const role = (session?.user as { role?: string } | undefined)?.role;
  const email = session?.user?.email?.trim().toLowerCase();
  return Boolean(
    session && (role === 'ADMIN' || email === 'the_subsaharan@proton.me')
  );
}

function clean(value: unknown, max: number): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim().slice(0, max);
  return trimmed === '' ? null : trimmed;
}

export async function GET() {
  try {
    if (!(await isAdminRequest())) {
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
    const orderCode = `HF-${crypto.randomInt(100000, 1000000)}`;

    const order = await prisma.feedOrder.create({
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

    return NextResponse.json(
      { order: { orderCode: order.orderCode, totalPrice: order.totalPrice } },
      { status: 201 }
    );
  } catch (error) {
    console.error('POST /api/haya-feeds/orders error:', error);
    return NextResponse.json({ error: 'Failed to place order' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    if (!(await isAdminRequest())) {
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