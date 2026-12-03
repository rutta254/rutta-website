'use client';

import { AdminSlideConfig, CloudMoreSlidesState } from '../../types';

type CloudMoreSlidesPanelProps = {
  slides: CloudMoreSlidesState;
  statusMessage: string;
  slideError: string;
  savingPlatform: 'tiktok' | 'instagram' | null;
  onUpdateSlideState: (platform: 'tiktok' | 'instagram', patch: Partial<AdminSlideConfig>) => void;
  onFileUpload: (platform: 'tiktok' | 'instagram', file: File | undefined) => void;
  onSaveUrls: (platform: 'tiktok' | 'instagram') => void;
  onResetAnimation: (platform: 'tiktok' | 'instagram') => void;
};

export default function CloudMoreSlidesPanel({
  slides,
  statusMessage,
  slideError,
  savingPlatform,
  onUpdateSlideState,
  onFileUpload,
  onSaveUrls,
  onResetAnimation,
}: CloudMoreSlidesPanelProps) {
  return (
    <section className="rounded-2xl bg-slate-900 border border-slate-800 p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-purple-400">
            CloudMore Collections
          </span>
          <h2 className="text-xl font-extrabold text-white mt-0.5">
            TikTok &amp; Instagram 9:16 Slide Media
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Upload or link demo videos and images of any aspect ratio — frames scale automatically with object-cover.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {statusMessage && (
            <span className="text-xs font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-3 py-1.5 rounded-lg">
              {statusMessage}
            </span>
          )}
          {slideError && (
            <span className="text-xs font-semibold text-rose-400 bg-rose-500/10 border border-rose-500/30 px-3 py-1.5 rounded-lg">
              {slideError}
            </span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {(['tiktok', 'instagram'] as const).map((platform) => {
          const isTikTok = platform === 'tiktok';
          const label = isTikTok ? 'TikTok' : 'Instagram';
          const config = slides[platform];
          const isBusy = savingPlatform === platform;

          return (
            <div
              key={platform}
              className="rounded-xl bg-slate-950/80 border border-slate-800 p-5 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3
                  className={`text-base font-bold ${
                    isTikTok ? 'text-cyan-400' : 'text-pink-400'
                  }`}
                >
                  {label} Slide (9:16) &bull;{' '}
                  <span className="text-xs uppercase text-slate-400">{config.mediaType}</span>
                </h3>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => onResetAnimation(platform)}
                  className="text-xs text-slate-400 hover:text-white underline transition disabled:opacity-50"
                >
                  Use Motion Demo
                </button>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Upload Demo Video or Image File
                </label>
                <input
                  type="file"
                  accept="video/*,image/*"
                  disabled={isBusy}
                  onChange={(e) => onFileUpload(platform, e.target.files?.[0])}
                  className="block w-full text-xs text-slate-300 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-slate-800 file:text-white hover:file:bg-slate-700 cursor-pointer disabled:opacity-50"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Video URL (MP4 / WebM)
                </label>
                <input
                  type="text"
                  value={config.videoUrl}
                  disabled={isBusy}
                  onChange={(e) => onUpdateSlideState(platform, { videoUrl: e.target.value })}
                  placeholder="https://res.cloudinary.com/..."
                  className="w-full rounded-xl bg-slate-900 border border-slate-800 focus:border-purple-500/60 focus:outline-none px-3.5 py-2 text-xs text-white placeholder:text-slate-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Image URL (Photo Slide / Video Poster)
                </label>
                <input
                  type="text"
                  value={config.imageUrl}
                  disabled={isBusy}
                  onChange={(e) => onUpdateSlideState(platform, { imageUrl: e.target.value })}
                  placeholder="https://res.cloudinary.com/..."
                  className="w-full rounded-xl bg-slate-900 border border-slate-800 focus:border-purple-500/60 focus:outline-none px-3.5 py-2 text-xs text-white placeholder:text-slate-500"
                />
              </div>

              <button
                type="button"
                disabled={isBusy}
                onClick={() => onSaveUrls(platform)}
                className="w-full py-2.5 rounded-xl bg-purple-500 hover:bg-purple-400 disabled:opacity-50 text-slate-950 text-xs font-bold transition"
              >
                {isBusy ? 'Saving...' : `Save ${label} Slide`}
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}