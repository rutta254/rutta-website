import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { SITE_SECTIONS, type SiteSectionKey } from './sections';

type AccessUser = {
  role: string;
  accessStatus: string | null;
  allowedSections: string[];
  profileComplete: boolean;
};

export function allowedFor(user: AccessUser): string[] {
  // Admin, and members from before approvals were added, keep everything
  const legacy =
    user.accessStatus === null && user.profileComplete && user.allowedSections.length === 0;
  if (user.role === 'ADMIN' || legacy) return SITE_SECTIONS.map((s) => s.key);
  return user.allowedSections;
}

export async function requireSectionAccess(
  userId: string | null | undefined,
  section: SiteSectionKey
) {
  if (!userId) redirect('/login');
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { role: true, accessStatus: true, allowedSections: true, profileComplete: true },
  });
  if (!user) redirect('/login');
  if (!allowedFor(user).includes(section)) redirect(`/hub?locked=${section}`);
  return true;
}