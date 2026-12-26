import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getIsAdmin } from '@/lib/isAdmin';
import { sendHayaEmail } from '@/lib/notify-haya';

export const dynamic = 'force-dynamic';

const include = { messages: { orderBy: { createdAt: 'asc' as const } } };
const fail = (error: string, status: number) => NextResponse.json({ error }, { status });
const site = () => process.env.NEXTAUTH_URL || 'http://localhost:3000';

type Thread = NonNullable<Awaited<ReturnType<typeof findThread>>>;

function findThread(where: { id: string } | { userId: string }) {
  return prisma.hayaThread.findUnique({ where, include });
}

function shape(t: Thread) {
  return {
    id: t.id,
    name: t.name,
    contact: t.phone ? `${t.email}, ${t.phone}` : t.email,
    scope: t.scope,
    status: t.status,
    messages: t.messages.map((m) => ({
      id: m.id,
      sender: m.sender,
      author: m.sender === 'engineer' ? 'Haya Structures' : t.name,
      text: m.text,
      time: m.createdAt.toLocaleString('en-KE', {
        timeZone: 'Africa/Nairobi', dateStyle: 'medium', timeStyle: 'short',
      }),
    })),
  };
}

// Admin sees every chat. A client sees only their own (?mine=1).
export async function GET(req: Request) {
  const { session, isAdmin } = await getIsAdmin();
  const userId = session?.user?.id;
  if (!userId) return fail('Please sign in.', 401);

  if (new URL(req.url).searchParams.get('mine')) {
    const thread = await findThread({ userId });
    return NextResponse.json({ inquiry: thread ? shape(thread) : null });
  }

  if (!isAdmin) return fail('Forbidden', 403);
  const threads = await prisma.hayaThread.findMany({ include, orderBy: { updatedAt: 'desc' } });
  return NextResponse.json({ inquiries: threads.map(shape) });
}

export async function POST(req: Request) {
  const { session, isAdmin } = await getIsAdmin();
  const userId = session?.user?.id;
  if (!userId) return fail('Please sign in.', 401);

  const body = await req.json().catch(() => null);
  const text = String(body?.message ?? '').trim().slice(0, 2000);
  if (!text) return fail('Please write a message.', 400);

  if (body.action === 'reply') {
    if (!isAdmin) return fail('Forbidden', 403);
    const target = await findThread({ id: String(body.inquiryId) });
    if (!target) return fail('Chat not found.', 404);

    await prisma.hayaThread.update({
      where: { id: target.id },
      data: { status: 'replied', messages: { create: { sender: 'engineer', text } } },
    });
    await sendHayaEmail(
      target.email,
      'Haya Structures replied to your message',
      `${text}\n\nReply on the website: ${site()}/haya-structures`
    );
    return NextResponse.json({ success: true });
  }

  const email = session.user?.email;
  if (!email) return fail('Your account has no email address.', 400);

  const name = session.user?.name || email;
  const scope = String(body.scope ?? '').slice(0, 100) || 'General inquiry';
  const phone = String(body.phone ?? '').trim().slice(0, 40) || null;
  const message = { sender: 'client', text };

  const thread = await prisma.hayaThread.upsert({
    where: { userId },
    create: { userId, name, email, phone, scope, messages: { create: message } },
    update: {
      scope, email, status: 'open',
      ...(phone ? { phone } : {}),
      messages: { create: message },
    },
    include,
  });

  await sendHayaEmail(
    process.env.ADMIN_NOTIFY_EMAIL || 'the_subsaharan@proton.me',
    `Haya Structures consultancy chat: ${name}`,
    `From: ${name} (${email})\nTopic: ${scope}\n\n${text}\n\nReply: ${site()}/haya-structures/admin`
  );

  return NextResponse.json({ inquiry: shape(thread) }, { status: 201 });
}