import Link from 'next/link';
import { getServerSession } from 'next-auth';
import { redirect } from 'next/navigation';
import { authOptions } from '@/lib/auth';
import PasswordSection from '../PasswordSection';

export const dynamic = 'force-dynamic';

export default async function PasswordPage() {
  const session = await getServerSession(authOptions);

  if (!session) {
    redirect('/login');
  }

  if (session.user.role === 'ADMIN') {
    redirect('/admin');
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-center items-center p-6">
      <div className="w-full max-w-md space-y-4">
        <PasswordSection />
        <div className="text-center text-xs">
          <Link href="/settings" className="text-slate-500 hover:text-slate-300 transition">
            &larr; Back to Settings
          </Link>
        </div>
      </div>
    </div>
  );
}