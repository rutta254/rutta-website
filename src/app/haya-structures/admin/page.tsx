'use client';

import { useEffect, useState, type FormEvent } from 'react';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import type { ClientInquiry, HayaProject } from '@/lib/hayaStore';

export default function HayaAdminPage() {
  const [adminToken, setAdminToken] = useState('');
  const [inquiries, setInquiries] = useState<ClientInquiry[]>([]);
  const [projects, setProjects] = useState<HayaProject[]>([]);
  const [selectedInquiryId, setSelectedInquiryId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [replyStatus, setReplyStatus] = useState('');

  // Project form state
  const [title, setTitle] = useState('');
  const [location, setLocation] = useState('Nairobi, Kenya');
  const [code, setCode] = useState('Eurocode 2');
  const [category, setCategory] = useState('Structural Design & Review');
  const [summary, setSummary] = useState('');
  const [highlights, setHighlights] = useState('RC framing, Load path check, Bar schedule');
  const [files, setFiles] = useState<File[]>([]);
  const [publishStatus, setPublishStatus] = useState('');
  const [publishing, setPublishing] = useState(false);

  const loadAll = async () => {
    const [inqRes, projRes] = await Promise.all([fetch('/api/inquiries'), fetch('/api/projects')]);
    const inqData = await inqRes.json().catch(() => ({}));
    const projData = await projRes.json().catch(() => ({}));
    const list: ClientInquiry[] = Array.isArray(inqData.inquiries) ? inqData.inquiries : [];
    setInquiries(list);
    setSelectedInquiryId((prev) => prev ?? list[0]?.id ?? null);
    setProjects(Array.isArray(projData.projects) ? projData.projects : []);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const activeInquiry = inquiries.find((i) => i.id === selectedInquiryId) ?? null;

  const sendReply = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeInquiry || !replyText.trim()) return;
    setReplyStatus('Sending reply...');
    const res = await fetch('/api/inquiries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'reply',
        inquiryId: activeInquiry.id,
        sender: 'engineer',
        author: 'Haya Structures Engineer',
        message: replyText.trim(),
      }),
    });
    if (!res.ok) {
      setReplyStatus('Could not send reply.');
      return;
    }
    setReplyText('');
    setReplyStatus('Reply sent.');
    await loadAll();
  };

  const publishProject = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !summary.trim()) return;
    setPublishing(true);
    setPublishStatus('Uploading project & images...');
    try {
      const form = new FormData();
      form.append('title', title.trim());
      form.append('location', location.trim());
      form.append('code', code.trim());
      form.append('category', category.trim());
      form.append('summary', summary.trim());
      form.append('highlights', highlights.trim());
      files.forEach((f) => form.append('images', f));

      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: adminToken.trim() ? { 'x-admin-token': adminToken.trim() } : undefined,
        body: form,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Upload failed');

      setTitle('');
      setSummary('');
      setFiles([]);
      setPublishStatus(`Published Project #${data.project.number}.`);
      await loadAll();
    } catch (err) {
      setPublishStatus(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-950 text-slate-100">
      <SiteHeader initials="HS" nameFirst="Haya" nameSecond="Admin" accent="sky" />

      <main className="mx-auto w-full max-w-6xl flex-1 space-y-8 px-4 py-8 sm:px-6">
        <div className="flex flex-col justify-between gap-4 rounded-3xl border border-amber-500/30 bg-slate-900/80 p-6 md:flex-row md:items-center">
          <div>
            <span className="rounded-full bg-amber-400/15 px-3 py-1 text-xs font-semibold text-amber-300">
              Engineer Console
            </span>
            <h1 className="mt-2 text-2xl font-black text-white">Haya Structures Admin Desk</h1>
            <p className="text-xs text-slate-400">
              Respond to client briefs and publish numbered multi-image projects to the gallery.
            </p>
          </div>
          <input
            type="password"
            placeholder="Admin token (if set)"
            value={adminToken}
            onChange={(e) => setAdminToken(e.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-xs text-slate-100 md:w-60"
          />
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* 1. Client Chat & Brief Inbox */}
          <section className="flex flex-col rounded-3xl border border-slate-800 bg-slate-900/70 p-6">
            <h2 className="text-lg font-extrabold text-white">Client Chat &amp; Brief Inbox</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {inquiries.map((inq) => (
                <button
                  key={inq.id}
                  type="button"
                  onClick={() => setSelectedInquiryId(inq.id)}
                  className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold ${
                    activeInquiry?.id === inq.id
                      ? 'border-sky-500 bg-sky-500 text-slate-950'
                      : 'border-slate-800 bg-slate-950 text-slate-300 hover:border-sky-400'
                  }`}
                >
                  {inq.name} · {inq.status}
                </button>
              ))}
            </div>

            {activeInquiry ? (
              <>
                <div className="mt-3 rounded-xl border border-slate-800 bg-slate-950/70 px-4 py-2.5 text-xs text-slate-400">
                  <strong className="text-white">{activeInquiry.name}</strong> ({activeInquiry.contact}) — {activeInquiry.scope}
                </div>
                <div className="mt-3 max-h-72 flex-1 space-y-2 overflow-y-auto rounded-2xl border border-slate-800 bg-slate-950 p-4">
                  {activeInquiry.messages.map((m) => (
                    <div
                      key={m.id}
                      className={`rounded-xl px-3.5 py-2 text-sm ${
                        m.sender === 'engineer'
                          ? 'ml-auto max-w-[85%] border border-amber-400/30 bg-amber-400/15 text-amber-100'
                          : 'mr-auto max-w-[85%] border border-slate-800 bg-slate-900 text-slate-200'
                      }`}
                    >
                      <div className="flex justify-between text-[11px] text-slate-400">
                        <span>{m.author}</span>
                        <span>{m.time}</span>
                      </div>
                      <p className="mt-1 whitespace-pre-wrap">{m.text}</p>
                    </div>
                  ))}
                </div>
                <form onSubmit={sendReply} className="mt-3 flex gap-2">
                  <input
                    type="text"
                    placeholder="Write engineer response..."
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    className="flex-1 rounded-full border border-slate-800 bg-slate-950 px-4 py-2.5 text-sm text-slate-100 focus:border-amber-400 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="rounded-full bg-amber-400 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-300"
                  >
                    Reply
                  </button>
                </form>
                {replyStatus && <p className="mt-2 text-xs text-slate-400">{replyStatus}</p>}
              </>
            ) : (
              <p className="mt-4 text-sm text-slate-400">No client inquiries yet.</p>
            )}
          </section>

          {/* 2. Publish Multi-Image Project */}
          <section className="rounded-3xl border border-slate-800 bg-slate-900/70 p-6">
            <h2 className="text-lg font-extrabold text-white">
              Publish Project #{projects.reduce((m, p) => Math.max(m, p.number), 0) + 1}
            </h2>
            <form onSubmit={publishProject} className="mt-4 space-y-3">
              <input
                type="text"
                required
                placeholder="Project title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-100"
              />
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <input
                  type="text"
                  placeholder="Location"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-slate-100"
                />
                <input
                  type="text"
                  placeholder="Code (e.g. EC2)"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  className="rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-slate-100"
                />
                <input
                  type="text"
                  placeholder="Category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-slate-100"
                />
              </div>
              <textarea
                required
                rows={4}
                placeholder="Project scope, structural system, design notes..."
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-100"
              />
              <input
                type="text"
                placeholder="Highlights (comma separated)"
                value={highlights}
                onChange={(e) => setHighlights(e.target.value)}
                className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2 text-xs text-slate-100"
              />
              <label className="block rounded-2xl border border-dashed border-slate-700 bg-slate-950 p-4 text-center text-xs text-slate-300">
                Upload multiple project images
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(e) => setFiles(Array.from(e.target.files ?? []))}
                  className="mt-2 block w-full text-xs text-slate-400"
                />
                {files.length > 0 && <span className="mt-1 block text-sky-400">{files.length} file(s) selected</span>}
              </label>
              <button
                type="submit"
                disabled={publishing}
                className="w-full rounded-full bg-sky-500 py-3 text-sm font-bold text-slate-950 hover:bg-sky-400 disabled:opacity-50"
              >
                {publishing ? 'Publishing...' : 'Publish to Gallery'}
              </button>
              {publishStatus && <p className="text-center text-xs text-emerald-400">{publishStatus}</p>}
            </form>
          </section>
        </div>
      </main>

      <SiteFooter name="Haya Structures" background="#06182b" />
    </div>
  );
}
