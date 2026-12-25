import { NextResponse } from 'next/server';
import { readStore, writeStore, type ClientInquiry } from '@/lib/hayaStore';

function timeNow() {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export async function GET() {
  const store = await readStore();
  return NextResponse.json({ inquiries: store.inquiries });
}

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as {
    action?: 'create' | 'reply';
    inquiryId?: string;
    name?: string;
    contact?: string;
    scope?: string;
    message?: string;
    sender?: 'client' | 'engineer';
    author?: string;
  } | null;

  const text = String(body?.message ?? '').trim();
  if (!text) {
    return NextResponse.json({ error: 'Message text is required.' }, { status: 400 });
  }

  const store = await readStore();

  if (body?.action === 'reply' && body.inquiryId) {
    const target = store.inquiries.find((i) => i.id === body.inquiryId);
    if (!target) {
      return NextResponse.json({ error: 'Inquiry not found.' }, { status: 404 });
    }
    const sender = body.sender === 'engineer' ? 'engineer' : 'client';
    target.messages.push({
      id: `msg-${Date.now()}`,
      sender,
      author: String(body.author || (sender === 'engineer' ? 'Haya Structures Engineer' : target.name || 'Client')),
      text,
      time: timeNow(),
    });
    if (sender === 'engineer') target.status = 'replied';
    await writeStore(store);
    return NextResponse.json({ inquiry: target });
  }

  const inquiry: ClientInquiry = {
    id: `inq-${Date.now()}`,
    name: String(body?.name ?? '').trim() || 'Client',
    contact: String(body?.contact ?? '').trim() || 'Not provided',
    scope: String(body?.scope ?? '').trim() || 'Direct Engineering Review',
    createdAt: new Date().toISOString().slice(0, 10),
    status: 'open',
    messages: [
      {
        id: `msg-${Date.now()}`,
        sender: 'client',
        author: String(body?.name ?? '').trim() || 'Client',
        text,
        time: timeNow(),
      },
    ],
  };

  store.inquiries.unshift(inquiry);
  await writeStore(store);
  return NextResponse.json({ inquiry }, { status: 201 });
}
