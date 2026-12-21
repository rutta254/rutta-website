'use client';

export const dynamic = 'force-dynamic';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { MAX_INLINE_IMAGE_BYTES, type AdminSectionId } from './types';
import AdminHeaderBar from './components/AdminHeaderBar';
import AdminSessionSlides from './components/AdminSessionSlides';
import ClientSessionBanner from './components/ClientSessionBanner';
import AdminFooterBar from './components/AdminFooterBar';
import MonitoringPanel from './components/MonitoringPanel';
import MembersPanel from './components/MembersPanel';

type SessionToggleMode = 'admin' | 'client' | 'monitoring' | 'members';

const ADMIN_USERNAME = 'the Sub-Saharan';
const ADMIN_USER_ID = 'RG000';
const AVATAR_STORAGE_KEY = 'rutta_admin_avatar_v1';

function formatTimer(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return [hours, minutes, seconds].map((val) => String(val).padStart(2, '0')).join(':');
}

export default function AdminLandingPage() {
  const sessionHook = useSession();
  const session = sessionHook?.data ?? null;

  const [avatarUrl, setAvatarUrl] = useState('');
  const [sessionMode, setSessionMode] = useState<SessionToggleMode>('admin');
  const [selectedSection, setSelectedSection] = useState<AdminSectionId | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    try {
      const savedAvatar = localStorage.getItem(AVATAR_STORAGE_KEY);
      if (savedAvatar) {
        setAvatarUrl(savedAvatar);
      } else if (session?.user?.image) {
        setAvatarUrl(session.user.image);
      }
    } catch {
      if (session?.user?.image) {
        setAvatarUrl(session.user.image);
      }
    }
  }, [session?.user?.image]);

  const handleAvatarChange = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) return;
    if (file.size > MAX_INLINE_IMAGE_BYTES) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAvatarUrl(reader.result);
        try {
          localStorage.setItem(AVATAR_STORAGE_KEY, reader.result);
        } catch {
          // Ignore storage errors
        }
      }
    };
    reader.readAsDataURL(file);
  };

  const formattedTimer = formatTimer(elapsedSeconds);

  const tabClass = (active: boolean, activeColors: string) =>
    `px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold border transition cursor-pointer ${
      active
        ? activeColors
        : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700'
    }`;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between px-4 py-4 sm:px-8 sm:py-5">
      <div className="max-w-6xl mx-auto w-full flex-1 flex flex-col justify-between gap-4">
        <AdminHeaderBar
          userId={ADMIN_USER_ID}
          username={ADMIN_USERNAME}
          avatarUrl={avatarUrl}
          onAvatarChange={handleAvatarChange}
        />

        <section className="rounded-2xl bg-slate-900/90 border border-slate-800 p-5 sm:p-6 space-y-5 my-auto">
          <div className="text-center space-y-1">
            <div className="text-xs font-bold uppercase tracking-widest text-cyan-400">
              Admin Landing Page
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              Welcome Mr. Universe
            </h1>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setSessionMode('admin')}
              className={tabClass(
                sessionMode === 'admin',
                'bg-cyan-500 text-slate-950 border-cyan-400'
              )}
            >
              Admin Session
            </button>

            <button
              type="button"
              onClick={() => {
                setSessionMode('monitoring');
                setSelectedSection(null);
              }}
              className={tabClass(
                sessionMode === 'monitoring',
                'bg-amber-400 text-slate-950 border-amber-300'
              )}
            >
              Monitoring
            </button>

            <button
              type="button"
              onClick={() => {
                setSessionMode('members');
                setSelectedSection(null);
              }}
              className={tabClass(
                sessionMode === 'members',
                'bg-violet-400 text-slate-950 border-violet-300'
              )}
            >
              Members
            </button>

            <button
              type="button"
              onClick={() => {
                setSessionMode('client');
                setSelectedSection(null);
              }}
              className={tabClass(
                sessionMode === 'client',
                'bg-emerald-400 text-slate-950 border-emerald-300'
              )}
            >
              View as Client
            </button>
          </div>

          {sessionMode === 'client' && <ClientSessionBanner href="/hub" />}

          {sessionMode === 'admin' && (
            <div className="space-y-4">
              <AdminSessionSlides
                selectedSection={selectedSection}
                onSelectSection={setSelectedSection}
              />

              {selectedSection === 'mr-universe' && (
                <div className="rounded-2xl bg-slate-950 border border-amber-500/30 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-amber-400">
                      Mr. Universe Backend
                    </span>
                    <h2 className="text-lg font-black text-white">
                      CloudMore Streaming &amp; Client Requests
                    </h2>
                    <p className="text-xs text-slate-400">
                      Manage TeraBox movie/series links, copy Telegram deep links, and review client
                      requests in the dedicated admin console.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <Link
                      href="/admin/mr-universe"
                      className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold transition"
                    >
                      Open Admin Console &rarr;
                    </Link>
                    <Link
                      href="/mr-universe"
                      className="px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-700 hover:border-amber-400 text-amber-300 text-xs font-bold transition"
                    >
                      Client View
                    </Link>
                  </div>
                </div>
              )}

              {selectedSection === 'cloudmore' && (
                <div className="rounded-2xl bg-slate-950 border border-fuchsia-500/30 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-fuchsia-400">
                      CloudMore Storefront Backend
                    </span>
                    <h2 className="text-lg font-black text-white">
                      9:16 Slides, Listings &amp; Orders
                    </h2>
                    <p className="text-xs text-slate-400">
                      Open the dedicated CloudMore admin manager or preview the public collections page.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <Link
                      href="/admin/cloudmore"
                      className="px-4 py-2.5 rounded-xl bg-fuchsia-400 hover:bg-fuchsia-300 text-slate-950 text-xs font-extrabold transition"
                    >
                      Open CloudMore Admin &rarr;
                    </Link>
                    <Link
                      href="/cloudmore-collections"
                      className="px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-700 hover:border-fuchsia-400 text-fuchsia-300 text-xs font-bold transition"
                    >
                      Client View
                    </Link>
                  </div>
                </div>
              )}
            </div>
          )}

          {sessionMode === 'monitoring' && <MonitoringPanel />}
          {sessionMode === 'members' && <MembersPanel />}
        </section>

        <AdminFooterBar formattedTimer={formattedTimer} />
      </div>
    </div>
  );
}