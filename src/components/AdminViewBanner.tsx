import Link from 'next/link';

type Props = { href: string; label: string };

export default function AdminViewBanner({ href, label }: Props) {
  return (
    <div className="bg-lime-400/10 border-b border-lime-400/30">
      <div className="max-w-6xl mx-auto px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="text-lime-200">You are viewing the client page as admin.</span>
        <Link href={href} className="font-bold text-lime-300 hover:text-white transition">
          {label} &rarr;
        </Link>
      </div>
    </div>
  );
}