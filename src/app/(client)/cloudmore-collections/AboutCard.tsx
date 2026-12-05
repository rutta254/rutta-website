import { FaShirt } from 'react-icons/fa6';
import { OFFERINGS } from './cloudmoreData';

export default function AboutCard() {
  const about = OFFERINGS.find((item) => item.type === 'about');
  if (!about) return null;

  return (
    <div
      id={about.id}
      className="lg:col-span-5 scroll-mt-20 rounded-2xl bg-slate-900/80 border border-slate-800 p-4 space-y-2 shadow-lg"
    >
      <div className="flex items-center justify-between gap-2">
        <span
          className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${about.badgeBg}`}
        >
          {about.badge}
        </span>
        <div
          className={`w-8 h-8 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-center ${about.accent}`}
        >
          <FaShirt className="text-xs" />
        </div>
      </div>

      <h2 className="text-base sm:text-lg font-bold text-white leading-snug">{about.title}</h2>
      <p className="text-xs text-slate-400 leading-relaxed">{about.description}</p>
    </div>
  );
}