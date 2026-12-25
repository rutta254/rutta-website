import { NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';
import { readStore, writeStore, type HayaProject, type ProjectImageItem } from '@/lib/hayaStore';

function isAuthorized(req: Request): boolean {
  const configured = process.env.HAYA_ADMIN_TOKEN;
  if (!configured) return true; // Set HAYA_ADMIN_TOKEN in prod to lock writes
  return req.headers.get('x-admin-token') === configured;
}

export async function GET() {
  const store = await readStore();
  const sorted = [...store.projects].sort((a, b) => a.number - b.number);
  return NextResponse.json({ projects: sorted });
}

export async function POST(req: Request) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: 'Unauthorized admin token.' }, { status: 401 });
  }

  const contentType = req.headers.get('content-type') || '';
  const store = await readStore();
  const nextNumber =
    store.projects.reduce((max, p) => Math.max(max, p.number), 0) + 1;

  let title = '';
  let location = '';
  let code = 'Eurocode 2';
  let category = 'Structural Design';
  let summary = '';
  let highlights: string[] = [];
  const images: ProjectImageItem[] = [];

  if (contentType.includes('multipart/form-data')) {
    const form = await req.formData();
    title = String(form.get('title') ?? '').trim();
    location = String(form.get('location') ?? '').trim();
    code = String(form.get('code') ?? 'Eurocode 2').trim();
    category = String(form.get('category') ?? 'Structural Design').trim();
    summary = String(form.get('summary') ?? '').trim();
    const rawHighlights = String(form.get('highlights') ?? '');
    highlights = rawHighlights
      .split(/\n|,/)
      .map((s) => s.trim())
      .filter(Boolean);

    const files = form.getAll('images').filter((v): v is File => v instanceof File && v.size > 0);
    const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'projects');

    for (let idx = 0; idx < files.length; idx++) {
      const file = files[idx];
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const fileName = `p${nextNumber}-${Date.now()}-${idx}-${safeName}`;
      const buffer = Buffer.from(await file.arrayBuffer());

      try {
        await fs.mkdir(uploadDir, { recursive: true });
        await fs.writeFile(path.join(uploadDir, fileName), buffer);
        images.push({ id: `img-${nextNumber}-${idx}`, url: `/uploads/projects/${fileName}`, caption: file.name });
      } catch {
        // Fallback if public/ is read-only
        const mime = file.type || 'image/jpeg';
        images.push({
          id: `img-${nextNumber}-${idx}`,
          url: `data:${mime};base64,${buffer.toString('base64')}`,
          caption: file.name,
        });
      }
    }
  } else {
    const body = (await req.json().catch(() => null)) as Partial<HayaProject> | null;
    title = String(body?.title ?? '').trim();
    location = String(body?.location ?? '').trim();
    code = String(body?.code ?? 'Eurocode 2').trim();
    category = String(body?.category ?? 'Structural Design').trim();
    summary = String(body?.summary ?? '').trim();
    highlights = Array.isArray(body?.highlights) ? body.highlights : [];
  }

  if (!title || !summary) {
    return NextResponse.json({ error: 'Project title and description are required.' }, { status: 400 });
  }

  const project: HayaProject = {
    id: `proj-${nextNumber}-${Date.now()}`,
    number: nextNumber,
    title,
    location: location || 'Site location TBC',
    code,
    category,
    summary,
    highlights,
    images,
    createdAt: new Date().toISOString().slice(0, 10),
  };

  store.projects.push(project);
  await writeStore(store);

  return NextResponse.json({ project }, { status: 201 });
}
