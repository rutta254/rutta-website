import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

type Msg = { role: string; content: string };

const denied = () => NextResponse.json({ error: 'Please sign in.' }, { status: 401 });

export async function GET(req: Request) {
  const userId = (await getServerSession(authOptions))?.user?.id;
  if (!userId) return denied();

  const id = new URL(req.url).searchParams.get('id');
  if (id) {
    const chat = await prisma.aiChat.findFirst({ where: { id, userId } });
    return NextResponse.json({ messages: chat?.messages ?? [] });
  }

  const chats = await prisma.aiChat.findMany({
    where: { userId },
    orderBy: { updatedAt: 'desc' },
    select: { id: true, title: true },
  });
  return NextResponse.json({ chats });
}

export async function POST(req: Request) {
  const userId = (await getServerSession(authOptions))?.user?.id;
  if (!userId) return denied();

  const body = await req.json().catch(() => null);
  const question = String(body?.question ?? '').slice(0, 4000);
  const answer = String(body?.answer ?? '').slice(0, 20000);
  if (!question || !answer) {
    return NextResponse.json({ error: 'Nothing to save.' }, { status: 400 });
  }

  const old = body.id
    ? await prisma.aiChat.findFirst({ where: { id: String(body.id), userId } })
    : null;

  const messages: Msg[] = [
    ...((old?.messages ?? []) as unknown as Msg[]),
    { role: 'user', content: question },
    { role: 'assistant', content: answer },
  ];

  const chat = old
    ? await prisma.aiChat.update({ where: { id: old.id }, data: { messages } })
    : await prisma.aiChat.create({ data: { userId, title: question.slice(0, 60), messages } });

  return NextResponse.json({ id: chat.id });
}