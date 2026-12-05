'use client';

type AdminHeaderBarProps = {
  userId: string;
  username: string;
  avatarUrl: string;
  onAvatarChange: (file: File | undefined) => void;
};

export default function AdminHeaderBar({
  userId,
  username,
  avatarUrl,
  onAvatarChange,
}: AdminHeaderBarProps) {
  return (
    <header className="flex items-center justify-between gap-4">
      <div className="flex items-center gap-3.5">
        <label className="relative h-12 w-12 rounded-xl bg-slate-900 border border-cyan-500/40 overflow-hidden flex items-center justify-center cursor-pointer shrink-0">
          {avatarUrl ? (
            <img src={avatarUrl} alt={username} className="h-full w-full object-cover" />
          ) : (
            <span className="text-sm font-black text-cyan-400">MU</span>
          )}
          <input
            type="file"
            accept="image/*"
            onChange={(e) => onAvatarChange(e.target.files?.[0])}
            className="hidden"
          />
        </label>

        <div className="leading-tight">
          <div className="text-sm font-bold text-white">{username}</div>
          <div className="text-xs font-mono text-cyan-400">{userId}</div>
        </div>
      </div>
    </header>
  );
}