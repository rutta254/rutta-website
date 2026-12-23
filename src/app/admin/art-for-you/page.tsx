import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import ArtForYouAdminManager from '@/components/admin/ArtForYouAdminManager';

export const dynamic = 'force-dynamic';

export default function AdminArtForYouPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100">
      <SiteHeader
        initials="RM"
        nameFirst="Admin"
        nameSecond="Art4U"
        accent="amber"
        backHref="/admin"
        backLabel="Admin"
      />
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8">
        <ArtForYouAdminManager />
      </main>
      <SiteFooter name="RUTTA.COM Admin" background="#020617" />
    </div>
  );
}
