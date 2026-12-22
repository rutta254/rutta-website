import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { USERNAME_PATTERN, isReservedUsername } from '@/lib/username';

export const dynamic = 'force-dynamic';

function clean(value: unknown, max: number): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim().slice(0, max);
  return trimmed === '' ? null : trimmed;
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
    }

    const input = body as Record<string, unknown>;

    const current = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { role: true },
    });
    if (!current) {
      return NextResponse.json({ error: 'Account not found.' }, { status: 404 });
    }

    const data: {
      username?: string | null;
      phone?: string | null;
      company?: string | null;
      country?: string | null;
      profileComplete: boolean;
    } = { profileComplete: true };

    // Username: only changed when it is sent. An empty value clears it.
    if ('username' in input) {
      const username = clean(input.username, 30);

      if (username === null) {
        data.username = null;
      } else {
        if (!USERNAME_PATTERN.test(username)) {
          return NextResponse.json(
            {
              error:
                'Username must be 3 to 30 characters: letters, numbers, dots and underscores, starting and ending with a letter or number.',
            },
            { status: 400 }
          );
        }

        if (current.role !== 'ADMIN' && isReservedUsername(username)) {
          return NextResponse.json(
            { error: 'That username is reserved. Please choose another.' },
            { status: 400 }
          );
        }

        // Case-insensitive: "Chege" and "chege" are the same name.
        const existing = await prisma.user.findFirst({
          where: {
            username: { equals: username, mode: 'insensitive' },
            NOT: { id: session.user.id },
          },
          select: { id: true },
        });
        if (existing) {
          return NextResponse.json(
            { error: 'Username is already taken. Please choose another.' },
            { status: 409 }
          );
        }

        data.username = username;
      }
    }

    if ('phone' in input) data.phone = clean(input.phone, 40);
    if ('company' in input) data.company = clean(input.company, 120);
    if ('country' in input) data.country = clean(input.country, 80);

    await prisma.user.update({
      where: { id: session.user.id },
      data,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Update profile error:', error);
    return NextResponse.json({ error: 'Failed to update profile' }, { status: 500 });
  }
}