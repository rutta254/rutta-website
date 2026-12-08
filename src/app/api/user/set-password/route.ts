import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import bcrypt from 'bcryptjs';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

// Tells the Settings page whether this account already has a password
export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { passwordHash: true },
  });

  return NextResponse.json({ hasPassword: Boolean(user?.passwordHash) });
}

// Sets a first password, or changes an existing one
export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // The admin signs in by magic link only
    if (session.user.role === 'ADMIN') {
      return NextResponse.json(
        { error: 'The admin account signs in with an email link only.' },
        { status: 403 }
      );
    }

    const { currentPassword, newPassword } = await req.json();

    if (
      typeof newPassword !== 'string' ||
      newPassword.length < 8 ||
      newPassword.length > 72
    ) {
      return NextResponse.json(
        { error: 'Password must be between 8 and 72 characters.' },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { passwordHash: true },
    });

    // Changing an existing password requires the current one
    if (user?.passwordHash) {
      if (typeof currentPassword !== 'string' || !currentPassword) {
        return NextResponse.json(
          { error: 'Enter your current password.' },
          { status: 400 }
        );
      }
      const ok = await bcrypt.compare(currentPassword, user.passwordHash);
      if (!ok) {
        return NextResponse.json(
          { error: 'Your current password is incorrect.' },
          { status: 400 }
        );
      }
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);
    await prisma.user.update({
      where: { id: session.user.id },
      data: { passwordHash },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Set password error:', error);
    return NextResponse.json({ error: 'Failed to save password.' }, { status: 500 });
  }
}