import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getIsAdmin } from '@/lib/isAdmin';
import { sendHayaEmail } from '@/lib/notify-haya';

export const dynamic = 'force-dynamic';

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

export async function GET(req: Request) {
  const { session, isAdmin } = await getIsAdmin();
  const userId = session?.user?.id;
  if (!userId) return fail('Please sign in.', 401);

  const mine = new URL(req.url).searchParams.get('mine');
  if (!mine && !isAdmin) return fail('Forbidden', 403);

  const messages = await prisma.feedMessage.findMany({
    where: mine ? { userId } : {},
    orderBy: { createdAt: 'asc' },
  });
  return NextResponse.json({ messages });
}

export async function POST(req: Request) {
  const { session, isAdmin } = await getIsAdmin();
  const userId = session?.user?.id;
  if (!userId) return fail('Please sign in.', 401);

  const body = await req.json().catch(() => null);
  const text = String(body?.message ?? '').trim().slice(0, 2000);
  if (!text) return fail('Please write a message.', 400);
  const site = process.env.NEXTAUTH_URL || 'http://localhost:3000';

  if (body.userId) {
    if (!isAdmin) return fail('Forbidden', 403);
    const client = await prisma.feedMessage.findFirst({ where: { userId: String(body.userId) } });
    if (!client) return fail('Chat not found.', 404);
    await prisma.feedMessage.create({
      data: { userId: client.userId, name: client.name, email: client.email, sender: 'admin', text },
    });
    await sendHayaEmail(client.email, 'Haya Feeds replied to your message', `${text}\n\n${site}/haya-feeds#invest`);
    return NextResponse.json({ success: true });
  }

  const email = session.user?.email;
  if (!email) return fail('Your account has no email address.', 400);
  const name = session.user?.name || email;

  await prisma.feedMessage.create({ data: { userId, name, email, sender: 'client', text } });
  await sendHayaEmail(
    'hayafeeds@gmail.com',
    `Haya Feeds chat: ${name}`,
    `From: ${name} (${email})\n\n${text}\n\nReply: ${site}/admin/feeds`
  );
  return NextResponse.json({ success: true }, { status: 201 });
}