'use client';

import { useEffect, useState } from 'react';
import type { HayaProject } from '@/lib/hayaStore';

const CONTACTS = [
  { id: 'email', label: 'Email', summary: 'advisory@hayastructures.com', href: 'mailto:advisory@hayastructures.com', copy: 'advisory@hayastructures.com' },
  { id: 'phone', label: 'Phone', summary: '+254743987087 / +254735547721', href: 'tel:+254743987087', copy: '+254743987087' },
  { id: 'whatsapp', label: 'WhatsApp', summary: 'wa.me/r.u.t.t.a · wa.me/haya.structures?s=t', href: 'https://wa.me/254743987087', copy: 'https://wa.me/r.u.t.t.a', ext: true },
  { id: 'linkedin', label: 'LinkedIn', summary: 'Haya Structures LLC', href: 'https://www.linkedin.com/company/haya-structures-llc/', copy: 'https://www.linkedin.com/company/haya-structures-llc/', ext: true },
  { id: 'tiktok', label: 'TikTok', summary: '@haya.structures', href: 'https://www.tiktok.com/@haya.structures', copy: 'https://www.tiktok.com/@haya.structures', ext: true },
] as const;

export default function ProjectsSection() {
  const [projects, setProjects] = useState<HayaProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [openId, setOpenId] = useState<string | null>(null);
  const [activePhoto, setActivePhoto] = useState<Record<string, number>>({});
  const [openContact, setOpenContact] = useState<string | null>('email');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let alive = true;
    fetch('/api/projects')
      .then((r) => r.json())
      .then((d) => {
        if (!alive) return;
        const list: HayaProject[] = Array.isArray(d.projects) ? d.projects : [];
        setProjects(list);
        if (list[0]) setOpenId(list[0].id);
      })
      .catch(() => {})
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, []);

  const currentContact = CONTACTS.find((c) => c.id === openContact) ?? null;

  const copyContact = async (val: string) => {
    try {
      await navigator.clipboard.writeText(val);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col items-center space-y-10">
      <section className="w-full rounded-3xl border border-slate-800 bg-slate-900/70 px-6 py-8 text-center">
        <span className="inline-flex rounded-full border border-sky-500/40 bg-sky-500/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-sky-400">
          Project Archive
        </span>
        <h2 className="mt-3 text-2xl font-black tracking-tight text-white sm:text-3xl">
          Haya Structures Projects
        </h2>
        <p className="mx-auto mt-2 max-w-2xl text-sm text-slate-400">
          Toggle any numbered project to view its full engineering scope, highlights, and multi-image gallery.
        </p>
      </section>

      <section className="w-full space-y-4">
        {loading && <p className="text-center text-sm text-slate-400">Loading projects...</p>}
        {!loading && projects.length === 0 && (
          <p className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 text-center text-sm text-slate-400">
            No projects published yet. Add Project #1 from the Haya Structures Admin desk.
          </p>
        )}

        {projects.map((proj) => {
          const isOpen = openId === proj.id;
          const photoIdx = activePhoto[proj.id] ?? 0;
          const hero = proj.images[photoIdx] ?? proj.images[0];

          return (
            <article
              key={proj.id}
              className="overflow-hidden rounded-3xl border border-slate-800 bg-slate-900/70 transition-colors hover:border-sky-500/40"
            >
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenId((prev) => (prev === proj.id ? null : proj.id))}
                className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left"
              >
                <div className="flex flex-wrap items-center gap-3">
                  <span className="rounded-full bg-sky-500 px-3 py-1 text-xs font-black text-slate-950">
                    Project #{proj.number}
                  </span>
                  <div>
                    <h3 className="text-base font-extrabold text-white sm:text-lg">{proj.title}</h3>
                    <p className="text-xs text-slate-400">
                      {proj.location} · {proj.category} · {proj.code}
                    </p>
                  </div>
                </div>
                <span className="rounded-full border border-slate-700 bg-slate-950 px-3.5 py-1 text-xs font-semibold text-sky-300">
                  {isOpen ? 'Hide' : 'Open'}
                </span>
              </button>

              {isOpen && (
                <div className="space-y-5 border-t border-slate-800/80 bg-slate-950/60 px-6 py-6">
                  <p className="text-sm leading-relaxed text-slate-200">{proj.summary}</p>

                  {proj.highlights.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {proj.highlights.map((h) => (
                        <span
                          key={h}
                          className="rounded-full border border-slate-800 bg-slate-900 px-3 py-1 text-xs text-slate-300"
                        >
                          {h}
                        </span>
                      ))}
                    </div>
                  )}

                  {proj.images.length > 0 ? (
                    <div className="space-y-3">
                      <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-950">
                        <img
                          src={hero.url}
                          alt={hero.caption || `${proj.title} photo ${photoIdx + 1}`}
                          className="h-72 w-full object-cover sm:h-96"
                        />
                      </div>
                      {proj.images.length > 1 && (
                        <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-5">
                          {proj.images.map((img, i) => (
                            <button
                              key={img.id}
                              type="button"
                              onClick={() => setActivePhoto((prev) => ({ ...prev, [proj.id]: i }))}
                              className={`overflow-hidden rounded-xl border transition-all ${
                                i === photoIdx ? 'border-sky-400 ring-2 ring-sky-400/40' : 'border-slate-800 opacity-75 hover:opacity-100'
                              }`}
                            >
                              <img src={img.url} alt={img.caption || `Thumbnail ${i + 1}`} className="h-20 w-full object-cover" />
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-dashed border-slate-800 p-6 text-center text-xs text-slate-500">
                      No images attached to Project #{proj.number} yet.
                    </div>
                  )}
                </div>
              )}
            </article>
          );
        })}
      </section>

      {/* Contact Details Footer Strip */}
      <section className="w-full rounded-3xl border border-slate-800 bg-slate-900/70 px-6 py-6 text-center">
        <h3 className="text-sm font-extrabold uppercase tracking-wider text-sky-400">
          Reach Haya Structures
        </h3>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {CONTACTS.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setOpenContact((prev) => (prev === c.id ? null : c.id))}
              className={`rounded-full border px-4 py-1.5 text-xs font-semibold transition-all ${
                openContact === c.id
                  ? 'border-sky-500 bg-sky-500 text-slate-950'
                  : 'border-slate-800 bg-slate-950 text-slate-300 hover:border-sky-400'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
        {currentContact && (
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-xs">
            <span className="text-slate-200">{currentContact.summary}</span>
            <a
              href={currentContact.href}
              target={'ext' in currentContact && currentContact.ext ? '_blank' : undefined}
              rel={'ext' in currentContact && currentContact.ext ? 'noreferrer' : undefined}
              className="rounded-full bg-sky-500 px-3 py-1 font-bold text-slate-950 hover:bg-sky-400"
            >
              Open
            </a>
            <button
              type="button"
              onClick={() => copyContact(currentContact.copy)}
              className="rounded-full border border-slate-700 px-3 py-1 text-slate-300 hover:border-sky-400"
            >
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
