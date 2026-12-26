import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { requireSectionAccess } from '@/lib/requireSection';

export const dynamic = 'force-dynamic';

export default async function Layout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession(authOptions);
  await requireSectionAccess(session?.user?.id, 'cloudmore-collections');
  return children;
}