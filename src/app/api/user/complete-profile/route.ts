import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import bcrypt from 'bcryptjs';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { phone, company, country, userType, password } = await req.json();

    let passwordHash: string | undefined;
    if (password) {
      if (typeof password !== 'string' || password.length < 8) {
        return NextResponse.json(
          { error: 'Password must be at least 8 characters' },
          { status: 400 }
        );
      }
      passwordHash = await bcrypt.hash(password, 12);
    }

    await prisma.user.update({
      where: { id: session.user.id },
      data: {
        phone,
        company,
        country,
        role: userType === 'STUDENT' ? 'STUDENT' : 'CLIENT',
        profileComplete: true,
        ...(passwordHash ? { passwordHash } : {}),
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Profile update error:', error);
    return NextResponse.json({ error: 'Failed to update profile' }, { status: 500 });
  }
}