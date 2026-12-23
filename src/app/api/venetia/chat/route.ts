// src/app/api/venetia/chat/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const threadId = req.nextUrl.searchParams.get('threadId')?.trim();
  const inbox = req.nextUrl.searchParams.get('inbox') === '1';

  try {
    if (inbox) {
      const messages = await prisma.venetiaChatMessage.findMany({
        orderBy: { createdAt: 'desc' },
        take: 100,
      });
      return NextResponse.json({ messages });
    }

    if (!threadId) {
      return NextResponse.json({ messages: [] });
    }

    const messages = await prisma.venetiaChatMessage.findMany({
      where: { threadId },
      orderBy: { createdAt: 'asc' },
    });

    return NextResponse.json({ messages });
  } catch {
    return NextResponse.json({ messages: [] }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const threadId = String(body.threadId || '').trim();
    const listingSlug = String(body.listingSlug || '').trim();
    const text = String(body.text || '').trim();

    if (!threadId || !listingSlug || !text) {
      return NextResponse.json({ error: 'Missing required fields.' }, { status: 400 });
    }

    const message = await prisma.venetiaChatMessage.create({
      data: {
        threadId,
        listingSlug,
        sender: body.sender === 'admin' ? 'admin' : 'buyer',
        senderName: String(body.senderName || 'Buyer').slice(0, 80),
        text: text.slice(0, 2000),
      },
    });

    return NextResponse.json({ message }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Failed to send message.' }, { status: 500 });
  }
}
