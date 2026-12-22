import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { USERNAME_PATTERN, isReservedUsername } from '@/lib/username';

export const dynamic = 'force-dynamic';

function generateCandidates(name: string): string[] {
  const clean = name.toLowerCase().replace(/[^a-z0-9\s]/g, '').trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  const first = parts[0] ?? 'user';
  const last = parts[1] ?? '';
  const year = new Date().getFullYear().toString().slice(-2);
  const num = Math.floor(Math.random() * 900) + 100;
  const num2 = Math.floor(Math.random() * 900) + 100;

  const suggestions: string[] = [];

  if (last) {
    suggestions.push(`${first}.${last}`);
    suggestions.push(`${first}_${last}`);
    suggestions.push(`${first}.${last}${year}`);
    suggestions.push(`${first[0]}.${last}`);
    suggestions.push(`${last}.${first}`);
  }

  suggestions.push(`${first}${num}`);
  suggestions.push(`${first}_${num2}`);
  suggestions.push(`${first}.ke`);
  suggestions.push(`${first}254`);
  suggestions.push(`${first}_rg`);

  // Deduplicate, keep only valid and allowed names.
  return [...new Set(suggestions)].filter(
    (s) => s.length <= 20 && USERNAME_PATTERN.test(s) && !isReservedUsername(s)
  );
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ suggestions: [] }, { status: 401 });
    }

    const body = await req.json().catch(() => null);
    const name = typeof body?.name === 'string' ? body.name.slice(0, 100) : '';

    const candidates = generateCandidates(name || 'user');

    // Drop names that someone else already has (case-insensitive).
    const taken = await prisma.user.findMany({
      where: {
        username: { in: candidates, mode: 'insensitive' },
        NOT: { id: session.user.id },
      },
      select: { username: true },
    });
    const takenSet = new Set(taken.map((u) => u.username?.toLowerCase()));

    const suggestions = candidates.filter((s) => !takenSet.has(s.toLowerCase())).slice(0, 6);

    return NextResponse.json({ suggestions });
  } catch {
    return NextResponse.json({ suggestions: [] });
  }
}