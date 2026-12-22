import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

export async function getIsAdmin() {
  const session = await getServerSession(authOptions);
  const role = (session?.user as { role?: string } | undefined)?.role;
  const email = session?.user?.email?.trim().toLowerCase();
  const isAdmin = Boolean(
    session && (role === 'ADMIN' || email === 'the_subsaharan@proton.me')
  );
  return { session, isAdmin };
}