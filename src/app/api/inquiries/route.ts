import { NextResponse } from 'next/server';
import { getIsAdmin } from '@/lib/isAdmin';
import { readStore, writeStore, type ClientInquiry } from '@/lib/hayaStore';

const timeNow = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
const forbidden = () => NextResponse.json({ error: 'Forbidden' }, { status: 403 });

export async function GET() {
  if (!(await getIsAdmin()).isAdmin) return forbidden();
  const store = await readStore();
  return NextResponse.json({ inquiries: store.inquiries });
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const text = String(body?.message ?? '').trim().slice(0, 2000);
  if (!text) return NextResponse.json({ error: 'Message text is required.' }, { status: 400 });

  const store = await readStore();

  if (body.action === 'reply') {
    if (!(await getIsAdmin()).isAdmin) return forbidden();
    const target = store.inquiries.find((i) => i.id === body.inquiryId);
    if (!target) return NextResponse.json({ error: 'Inquiry not found.' }, { status: 404 });
    target.messages.push({
      id: `msg-${Date.now()}`, sender: 'engineer',
      author: 'Haya Structures Engineer', text, time: timeNow(),
    });
    target.status = 'replied';
    await writeStore(store);
    return NextResponse.json({ inquiry: target });
  }

  const name = String(body.name ?? '').trim().slice(0, 100) || 'Client';
  const inquiry: ClientInquiry = {
    id: `inq-${Date.now()}`,
    name,
    contact: String(body.contact ?? '').trim().slice(0, 150) || 'Not provided',
    scope: String(body.scope ?? '').trim().slice(0, 100) || 'Direct Engineering Review',
    createdAt: new Date().toISOString().slice(0, 10),
    status: 'open',
    messages: [{ id: `msg-${Date.now()}`, sender: 'client', author: name, text, time: timeNow() }],
  };
  store.inquiries.unshift(inquiry);
  await writeStore(store);
  return NextResponse.json({ inquiry }, { status: 201 });
}