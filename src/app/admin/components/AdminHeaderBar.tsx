'use client';

type AdminHeaderBarProps = {
  userId: string;
  username: string;
  usernameInput: string;
  avatarUrl: string;
  email?: string | null;
  onUsernameInputChange: (value: string) => void;
  onSaveUsername: (e: React.FormEvent) => void;
  onAvatarChange: (file: File | undefined) => void;
};

export default function AdminHeaderBar({
  userId,
  username,
  usernameInput,
  avatarUrl,
  email,
  onUsernameInputChange,
  onSaveUsername,
  onAvatarChange,
}: AdminHeaderBarProps) {
  return (
    <header className="rounded-2xl bg-slate-900 border border-slate-800 p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
      <div className="flex items-center gap-4">
        <label className="relative h-14 w-14 rounded-2xl bg-slate-950 border border-cyan-500/40 overflow-hidden flex items-center justify-center cursor-pointer shrink-0">
          {avatarUrl ? (
            <img src={avatarUrl} alt={username} className="h-full w-full object-cover" />
          ) : (
            <span className="text-base font-black text-cyan-400">MU</span>
          )}
          <input
            type="file"
            accept="image/*"
            onChange={(e) => onAvatarChange(e.target.files?.[0])}
            className="hidden"
          />
        </label>

        <div className="space-y-0.5">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 font-bold">
              User ID: {userId}
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-200 font-semibold">
              Username: {username}
            </span>
          </div>
          <p className="text-[11px] text-slate-400">
            Click profile picture to upload &bull; {email || 'Admin Session Active'}
          </p>
        </div>
      </div>

      <form onSubmit={onSaveUsername} className="flex items-center gap-2 w-full md:w-auto">
        <input
          type="text"
          value={usernameInput}
          onChange={(e) => onUsernameInputChange(e.target.value)}
          placeholder="Admin username (e.g. the Sub-Saharan)"
          className="flex-1 md:w-60 rounded-xl bg-slate-950 border border-slate-800 focus:border-cyan-500 focus:outline-none px-3 py-2 text-xs text-white"
        />
        <button
          type="submit"
          className="px-3.5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold transition cursor-pointer shrink-0"
        >
          Set Username
        </button>
      </form>
    </header>
  );
}