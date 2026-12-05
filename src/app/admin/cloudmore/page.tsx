'use client';

export const dynamic = 'force-dynamic';

import Link from 'next/link';
import { useCloudMoreAdmin } from '../components/cloudmore/useCloudMoreAdmin';

export default function CloudMoAdminPage() {
  const {
    slides,
    statusMessage,
    slideError,
    savingPlatform,
    handleFileUpload,
    handleResetAnimation,
  } = useCloudMoreAdmin();

  const handleDeleteCurrentMedia = async (platform: 'tiktok' | 'instagram') => {
    await handleResetAnimation(platform);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 px-4 py-6 sm:px-8">
      <div className="max-w-5xl mx-auto space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <span className="text-xs font-extrabold uppercase tracking-widest text-fuchsia-400">
              CM CloudMo
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-white">
              CloudMo Gallery Admin
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/cloudmore-collections"
              className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-200 transition"
            >
              View Client Gallery &rarr;
            </Link>
            <Link
              href="/admin"
              className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold transition"
            >
              &larr; Admin Landing
            </Link>
          </div>
        </header>

        {statusMessage && (
          <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-4 py-3 text-xs font-semibold text-emerald-300">
            {statusMessage}
          </div>
        )}

        {slideError && (
          <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 px-4 py-3 text-xs font-semibold text-rose-300">
            {slideError}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {(['tiktok', 'instagram'] as const).map((platform) => {
            const isTikTok = platform === 'tiktok';
            const label = isTikTok ? 'TikTok Slide' : 'Instagram Slide';
            const current = slides[platform];
            const isBusy = savingPlatform === platform;
            const hasCustomMedia =
              current.mediaType !== 'animation' ||
              Boolean(current.videoUrl) ||
              Boolean(current.imageUrl);

            return (
              <section
                key={platform}
                className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h2
                    className={`text-lg font-extrabold ${
                      isTikTok ? 'text-cyan-400' : 'text-pink-400'
                    }`}
                  >
                    {label} (9:16)
                  </h2>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase bg-slate-950 border border-slate-800 text-slate-300">
                    {current.mediaType}
                  </span>
                </div>

                <div className="aspect-[9/16] max-h-80 mx-auto rounded-xl bg-slate-950 border border-slate-800 overflow-hidden flex items-center justify-center">
                  {current.mediaType === 'video' && current.videoUrl ? (
                    <video
                      src={current.videoUrl}
                      poster={current.imageUrl || undefined}
                      controls
                      autoPlay
                      muted
                      loop
                      playsInline
                      className="h-full w-full object-cover"
                    />
                  ) : current.mediaType === 'image' && current.imageUrl ? (
                    <img
                      src={current.imageUrl}
                      alt={`${label} preview`}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="text-center px-4 space-y-1">
                      <p className="text-xs font-bold text-slate-300">Motion Animation Active</p>
                      <p className="text-[11px] text-slate-500">
                        Upload a 9:16 video or image to replace this slide on the client page.
                      </p>
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-slate-300">
                    Upload / Replace {isTikTok ? 'TikTok' : 'Instagram'} Video or Image
                  </label>
                  <input
                    type="file"
                    accept="video/*,image/*"
                    disabled={isBusy}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.currentTarget.value = '';
                      if (file) {
                        handleFileUpload(platform, file);
                      }
                    }}
                    className="block w-full text-xs text-slate-300 file:mr-3 file:py-2 file:px-3.5 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-fuchsia-500 file:text-slate-950 hover:file:bg-fuchsia-400 cursor-pointer disabled:opacity-50"
                  />
                </div>

                <div className="pt-1 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    disabled={isBusy || !hasCustomMedia}
                    onClick={() => handleDeleteCurrentMedia(platform)}
                    className="w-full py-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 disabled:opacity-40 border border-rose-500/40 text-rose-300 text-xs font-bold transition cursor-pointer"
                  >
                    {isBusy
                      ? 'Updating...'
                      : `Delete ${isTikTok ? 'TikTok' : 'Instagram'} Media`}
                  </button>
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}