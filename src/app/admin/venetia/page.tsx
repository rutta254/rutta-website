'use client';

import Link from 'next/link';
import VenetiaAdminManager from '@/components/admin/VenetiaAdminManager';

export default function AdminVenetiaPage() {
  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 p-4 sm:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <Link href="/admin/mr-universe" className="text-xs text-amber-400 hover:underline">
            &larr; Open Mr. Universe Admin (CloudMo + Venetia Toggles)
          </Link>
        </header>
        <VenetiaAdminManager />
      </div>
    </main>
  );
}
