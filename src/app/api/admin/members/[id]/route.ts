import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

type Ctx = { params: Promise<{ id: string }> };

async function requireAdminAndTarget(id: string) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || session.user.role !== 'ADMIN') {
    return { error: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) };
  }

  if (id === session.user.id) {
    return {
      error: NextResponse.json(
        { error: 'You cannot change your own account here.' },
        { status: 400 }
      ),
    };
  }

  const target = await prisma.user.findUnique({ where: { id } });
  if (!target) {
    return { error: NextResponse.json({ error: 'Member not found.' }, { status: 404 }) };
  }

  if (target.role === 'ADMIN' || target.username === 'RG000') {
    return {
      error: NextResponse.json(
        { error: 'Admin accounts cannot be changed from this screen.' },
        { status: 400 }
      ),
    };
  }

  return { target };
}

function clean(value: unknown, max: number): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim().slice(0, max);
  return trimmed === '' ? null : trimmed;
}

export async function PATCH(req: Request, ctx: Ctx) {
  try {
    const { id } = await ctx.params;
    const check = await requireAdminAndTarget(id);
    if (check.error) return check.error;

    const body = await req.json();

    const data: {
      name?: string | null;
      phone?: string | null;
      company?: string | null;
      country?: string | null;
      role?: string;
    } = {};

    if ('name' in body) data.name = clean(body.name, 100);
    if ('phone' in body) data.phone = clean(body.phone, 40);
    if ('company' in body) data.company = clean(body.company, 120);
    if ('country' in body) data.country = clean(body.country, 80);
    if ('role' in body) {
      if (body.role !== 'CLIENT' && body.role !== 'STUDENT') {
        return NextResponse.json({ error: 'Invalid role.' }, { status: 400 });
      }
      data.role = body.role;
    }

    await prisma.user.update({ where: { id }, data });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Update member error:', error);
    return NextResponse.json({ error: 'Failed to update member.' }, { status: 500 });
  }
}

export async function DELETE(_req: Request, ctx: Ctx) {
  try {
    const { id } = await ctx.params;
    const check = await requireAdminAndTarget(id);
    if (check.error) return check.error;

    const email = check.target.email?.toLowerCase();

    await prisma.user.delete({ where: { id } });

    // Also clear any pending sign-in or reset links for that email
    if (email) {
      await prisma.verificationToken.deleteMany({
        where: { identifier: { in: [email, `reset:${email}`] } },
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete member error:', error);
    return NextResponse.json({ error: 'Failed to delete member.' }, { status: 500 });
  }
}