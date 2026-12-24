import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import type { SiteSectionKey } from './sections';

export async function requireSectionAccess(
  userId: string | null | undefined,
  section: SiteSectionKey
) {
  if (!userId) redirect('/login');

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { role: true, allowedSections: true },
  });

  if (!user) redirect('/login');
  if (user.role === 'ADMIN') return true;

  const allowed: string[] = Array.isArray(user.allowedSections)
    ? user.allowedSections
    : [];

  if (!allowed.includes(section)) {
    redirect(`/hub?locked=${section}`);
  }

  return true;
}
