import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getIsAdmin } from '@/lib/isAdmin';

export const dynamic = 'force-dynamic';

// With ?slug=...  : the chat for one item (public). Emails are hidden unless you are admin.
// Without a slug  : the full inbox (admin only), newest first, with emails.
export async function GET(req: Request) {
  const slug = new URL(req.url).searchParams.get('slug');
  const { isAdmin } = await getIsAdmin();

  if (!slug) {
    if (!isAdmin) return NextResponse.json({ error: 'Not allowed.' }, { status: 403 });

    const rows = await prisma.merakiMessage.findMany({
      orderBy: { createdAt: 'desc' },
      take: 300,
    });
    const messages = rows.map((m) => ({
      id: m.id,
      senderName: m.senderName,
      senderEmail: m.senderEmail,
      channel: m.channel,
      body: m.body,
      fromAdmin: m.fromAdmin,
      createdAt: m.createdAt.toISOString(),
    }));
    return NextResponse.json({ messages });
  }

  const item = await prisma.merakiItem.findUnique({ where: { slug } });
  if (!item) return NextResponse.json({ messages: [] });

  const rows = await prisma.merakiMessage.findMany({
    where: { itemId: item.id },
    orderBy: { createdAt: 'asc' },
    take: 200,
  });

  const messages = rows.map((m) => ({
    id: m.id,
    senderName: m.senderName,
    senderEmail: isAdmin ? m.senderEmail : null,
    channel: m.channel,
    body: m.body,
    fromAdmin: m.fromAdmin,
    createdAt: m.createdAt.toISOString(),
  }));

  return NextResponse.json({ messages });
}

// Anyone can post a message; only a signed-in admin can post as admin.
export async function POST(req: Request) {
  const b = await req.json().catch(() => null);

  const slug = String(b?.slug ?? '').trim();
  const body = String(b?.body ?? '').trim().slice(0, 1000);
  const senderName = (String(b?.senderName ?? '').trim() || 'Client').slice(0, 60);
  const senderEmail = b?.senderEmail ? String(b.senderEmail).trim().slice(0, 120) : null;

  if (!slug || !body) {
    return NextResponse.json({ error: 'Message is empty.' }, { status: 400 });
  }

  const item = await prisma.merakiItem.findUnique({ where: { slug } });
  if (!item) {
    return NextResponse.json({ error: 'This item has not been published yet.' }, { status: 404 });
  }

  const { isAdmin } = await getIsAdmin();
  const fromAdmin = Boolean(b?.fromAdmin) && isAdmin;

  const message = await prisma.merakiMessage.create({
    data: {
      itemId: item.id,
      senderName: fromAdmin ? 'Meraki Ranch' : senderName,
      senderEmail,
      channel: senderEmail ? 'email' : 'chat',
      body,
      fromAdmin,
    },
  });

  return NextResponse.json({ ok: true, id: message.id });
}