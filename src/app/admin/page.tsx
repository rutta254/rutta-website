'use client';

export const dynamic = 'force-dynamic';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { MAX_INLINE_IMAGE_BYTES } from './types';
import AdminHeaderBar from './components/AdminHeaderBar';
import AdminSessionSlides from './components/AdminSessionSlides';
import ClientSessionBanner from './components/ClientSessionBanner';
import AdminFooterBar from './components/AdminFooterBar';
import MonitoringPanel from './components/MonitoringPanel';
import MembersPanel from './components/MembersPanel';
import FeedsAdminPanel from './components/FeedsAdminPanel';

type SessionToggleMode = 'admin' | 'client' | 'monitoring' | 'members' | 'feeds';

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
              onClick={() => setSessionMode('monitoring')}
              className={tabClass(
                sessionMode === 'monitoring',
                'bg-amber-400 text-slate-950 border-amber-300'
              )}
            >
              Monitoring
            </button>

            <button
              type="button"
              onClick={() => setSessionMode('members')}
              className={tabClass(
                sessionMode === 'members',
                'bg-violet-400 text-slate-950 border-violet-300'
              )}
            >
              Members
            </button>

            <button
              type="button"
              onClick={() => setSessionMode('feeds')}
              className={tabClass(
                sessionMode === 'feeds',
                'bg-lime-400 text-slate-950 border-lime-300'
              )}
            >
              Feeds
            </button>

            <button
              type="button"
              onClick={() => setSessionMode('client')}
              className={tabClass(
                sessionMode === 'client',
                'bg-emerald-400 text-slate-950 border-emerald-300'
              )}
            >
              View as Client
            </button>
          </div>

          {sessionMode === 'client' && <ClientSessionBanner href="/hub" />}
          {sessionMode === 'admin' && <AdminSessionSlides />}
          {sessionMode === 'monitoring' && <MonitoringPanel />}
          {sessionMode === 'members' && <MembersPanel />}
          {sessionMode === 'feeds' && <FeedsAdminPanel />}
        </section>

        <AdminFooterBar formattedTimer={formattedTimer} />
      </div>
    </div>
  );
}