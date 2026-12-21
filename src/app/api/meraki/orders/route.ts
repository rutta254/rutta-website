import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const orders = await prisma.merakiOrder.findMany({
      include: {
        item: {
          select: {
            slug: true,
            title: true,
            section: true,
            unitLabel: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    return NextResponse.json({ orders });
  } catch (err) {
    console.error('GET /api/meraki/orders failed:', err);
    return NextResponse.json({ error: 'Failed to load orders' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const slug = String(body.slug || '').trim();
    const buyerName = String(body.buyerName || '').trim();
    const buyerContact = String(body.buyerContact || '').trim();
    const quantity = Math.max(1, Number(body.quantity) || 1);
    const notes = body.notes ? String(body.notes).trim() : null;

    if (!slug || !buyerName || !buyerContact) {
      return NextResponse.json(
        { error: 'slug, buyerName, and buyerContact are required' },
        { status: 400 }
      );
    }

    const item = await prisma.merakiItem.findUnique({ where: { slug } });
    if (!item) {
      return NextResponse.json({ error: 'Meraki item not found' }, { status: 404 });
    }

    const orderCode = `MRK-${Date.now().toString(36).toUpperCase()}`;
    const totalKes = item.priceKes * quantity;

    const order = await prisma.merakiOrder.create({
      data: {
        orderCode,
        itemId: item.id,
        quantity,
        totalKes,
        buyerName,
        buyerContact,
        notes,
      },
      include: {
        item: {
          select: { slug: true, title: true, section: true, unitLabel: true },
        },
      },
    });

    return NextResponse.json({ order }, { status: 201 });
  } catch (err) {
    console.error('POST /api/meraki/orders failed:', err);
    return NextResponse.json({ error: 'Failed to create order' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const { id, status } = await req.json();
    if (!id || !status) {
      return NextResponse.json({ error: 'id and status are required' }, { status: 400 });
    }

    const order = await prisma.merakiOrder.update({
      where: { id: String(id) },
      data: { status: String(status) },
    });

    return NextResponse.json({ order });
  } catch (err) {
    console.error('PATCH /api/meraki/orders failed:', err);
    return NextResponse.json({ error: 'Failed to update order' }, { status: 500 });
  }
}