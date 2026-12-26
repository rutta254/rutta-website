import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { allowedFor } from '@/lib/requireSection';
import { SITE_SECTIONS } from '@/lib/sections';
import HubClient from './HubClient';

export const dynamic = 'force-dynamic';

export default async function HubPage() {
  const session = await getServerSession(authOptions);

  const user = session?.user?.id
    ? await prisma.user.findUnique({
        where: { id: session.user.id },
        select: {
          id: true, name: true, username: true, image: true, role: true, clientNumber: true,
          profileComplete: true, accessStatus: true, allowedSections: true,
        },
      })
    : null;

  if (user && user.role !== 'ADMIN' && (user.accessStatus === 'PENDING' || user.accessStatus === 'REJECTED')) {
    const pending = user.accessStatus === 'PENDING';
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
        <div className="max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-8 text-center space-y-4">
          <h1 className="text-2xl font-black text-cyan-400">
            {pending ? 'Waiting for approval' : 'Request not approved'}
          </h1>
          <p className="text-sm text-slate-400">
            {pending
              ? 'Your inquiry has been received. Check back once the admin has reviewed it.'
              : 'Your request for access was not approved.'}
          </p>
          <div className="flex justify-center gap-4 text-sm">
            <a href="/hub" className="text-cyan-400">Check again</a>
            <a href="/api/auth/signout" className="text-slate-400">Sign out</a>
          </div>
        </div>
      </div>
    );
  }

  const allowed = user ? allowedFor(user) : null;
  const hidden = allowed
    ? SITE_SECTIONS.filter((s) => !allowed.includes(s.key)).map((s) => `main a[href="${s.href}"]`)
    : [];

  return (
    <>
      {hidden.length > 0 && <style>{`${hidden.join(',')}{display:none}`}</style>}
      <HubClient userProfile={user} />
    </>
  );
}