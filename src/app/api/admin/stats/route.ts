import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

const DAY = 24 * 60 * 60 * 1000;

async function visitsSince(since: Date) {
  const [views, visitors] = await Promise.all([
    prisma.pageView.count({ where: { createdAt: { gte: since } } }),
    prisma.pageView.groupBy({
      by: ['visitorId'],
      where: { createdAt: { gte: since } },
    }),
  ]);
  return { views, visitors: visitors.length };
}

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const now = Date.now();
  const members = { role: { not: 'ADMIN' } };

  const [
    totalMembers,
    onlineNow,
    active24h,
    newThisWeek,
    latestMembers,
    visits24h,
    visits30d,
    visits365d,
    topPages,
    dailyRaw,
  ] = await Promise.all([
    prisma.user.count({ where: members }),
    prisma.user.count({
      where: { ...members, lastSeenAt: { gte: new Date(now - 5 * 60 * 1000) } },
    }),
    prisma.user.count({
      where: { ...members, lastSeenAt: { gte: new Date(now - DAY) } },
    }),
    prisma.user.count({
      where: { ...members, createdAt: { gte: new Date(now - 7 * DAY) } },
    }),
    prisma.user.findMany({
      where: members,
      orderBy: { createdAt: 'desc' },
      take: 10,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        clientNumber: true,
        createdAt: true,
        lastSeenAt: true,
      },
    }),
    visitsSince(new Date(now - DAY)),
    visitsSince(new Date(now - 30 * DAY)),
    visitsSince(new Date(now - 365 * DAY)),
    prisma.pageView.groupBy({
      by: ['path'],
      where: { createdAt: { gte: new Date(now - 30 * DAY) } },
      _count: { path: true },
      orderBy: { _count: { path: 'desc' } },
      take: 8,
    }),
    prisma.$queryRaw<{ day: string; views: number }[]>`
      SELECT to_char(("createdAt" AT TIME ZONE 'Africa/Nairobi')::date, 'YYYY-MM-DD') AS day,
             COUNT(*)::int AS views
      FROM "PageView"
      WHERE "createdAt" >= ${new Date(now - 31 * DAY)}
      GROUP BY 1
      ORDER BY 1
    `,
  ]);

  // Last 30 days in Nairobi time (UTC+3), with zero-view days filled in
  const byDay = new Map(dailyRaw.map((r) => [r.day, r.views]));
  const daily = Array.from({ length: 30 }, (_, i) => {
    const day = new Date(now + 3 * 60 * 60 * 1000 - (29 - i) * DAY)
      .toISOString()
      .slice(0, 10);
    return { day, views: byDay.get(day) ?? 0 };
  });

  return NextResponse.json({
    members: { total: totalMembers, onlineNow, active24h, newThisWeek },
    latestMembers,
    visits: { last24h: visits24h, last30d: visits30d, last365d: visits365d },
    topPages: topPages.map((p) => ({ path: p.path, views: p._count.path })),
    daily,
    generatedAt: new Date().toISOString(),
  });
}