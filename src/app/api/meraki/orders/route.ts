import { NextResponse } from 'next/server';
import { randomBytes } from 'crypto';
import { prisma } from '@/lib/prisma';
import { getIsAdmin } from '@/lib/isAdmin';
import { sendHayaEmail } from '@/lib/notify-haya';
import { CATEGORIES } from '@/lib/merakiRanchData';

export const dynamic = 'force-dynamic';

const STATUSES = ['PENDING', 'CONFIRMED', 'PAID', 'DELIVERED', 'CANCELLED'];
const fail = (error: string, status: number) => NextResponse.json({ error }, { status });
const text = (v: unknown, max: number) => String(v ?? '').trim().slice(0, max);

export async function GET(req: Request) {
  const { session, isAdmin } = await getIsAdmin();
  const userId = session?.user?.id;
  if (!userId) return fail('Please sign in.', 401);
  const mine = new URL(req.url).searchParams.get('mine');
  if (!mine && !isAdmin) return fail('Not allowed.', 403);

  const orders = await prisma.merakiOrder.findMany({
    where: mine ? { userId } : {},
    include: { item: { select: { title: true, unitLabel: true } } },
    orderBy: { createdAt: 'desc' },
    take: 100,
  });
  return NextResponse.json({ orders });
}

export async function POST(req: Request) {
  const { session } = await getIsAdmin();
  const userId = session?.user?.id;
  if (!userId) return fail('Please sign in.', 401);

  const b = await req.json().catch(() => null);
  const category = CATEGORIES.find((c) => c.slug === b?.slug);
  const buyerName = text(b?.buyerName, 80);
  const buyerContact = text(b?.buyerContact, 120);
  if (!category || !buyerName || !buyerContact) return fail('Name and contact are required.', 400);

  const item = await prisma.merakiItem.upsert({
    where: { slug: category.slug },
    update: {},
    create: { slug: category.slug, section: 'category', title: category.title, tagline: '', story: '' },
  });
  if (!item.inStock) return fail('This is not available at the moment.', 400);

  const quantity = Math.min(10000, Math.max(1, Math.round(Number(b.quantity) || 1)));
  const notes = [text(b.variety, 80), text(b.notes, 500)].filter(Boolean).join(': ') || null;
  const orderCode = `MRK-${randomBytes(4).toString('hex').toUpperCase()}`;

  await prisma.merakiOrder.create({
    data: { orderCode, itemId: item.id, userId, quantity, totalKes: item.priceKes * quantity, buyerName, buyerContact, notes },
  });
  await sendHayaEmail(
    process.env.ADMIN_NOTIFY_EMAIL || 'the_subsaharan@proton.me',
    `Meraki Ranch order ${orderCode}`,
    `${quantity} x ${category.title}\n${notes ?? ''}\nFrom: ${buyerName} (${buyerContact})`
  );
  return NextResponse.json({ orderCode }, { status: 201 });
}

export async function PATCH(req: Request) {
  if (!(await getIsAdmin()).isAdmin) return fail('Not allowed.', 403);
  const b = await req.json().catch(() => null);
  if (!b?.id || !STATUSES.includes(b.status)) return fail('Invalid request.', 400);

  const order = await prisma.merakiOrder.update({
    where: { id: String(b.id) },
    data: { status: b.status, totalKes: Math.max(0, Math.round(Number(b.totalKes) || 0)) },
  });

  if (b.status === 'CONFIRMED' && order.userId) {
    const user = await prisma.user.findUnique({ where: { id: order.userId } });
    if (user?.email) {
      await sendHayaEmail(
        user.email,
        `Meraki Ranch confirmed order ${order.orderCode}`,
        `Total: KES ${order.totalKes}\nSign in to pay: ${process.env.NEXTAUTH_URL || ''}/meraki-ranch`
      );
    }
  }
  return NextResponse.json({ order });
}