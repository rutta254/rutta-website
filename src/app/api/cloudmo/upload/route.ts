import { NextRequest, NextResponse } from 'next/server';
import { v2 as cloudinary } from 'cloudinary';
import { getIsAdmin } from '@/lib/isAdmin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_BYTES = 4 * 1024 * 1024; // Vercel rejects bodies over about 4.5 MB

export async function POST(req: NextRequest) {
  try {
    if (!(await getIsAdmin()).isAdmin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const file = (await req.formData()).get('file');
    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'No image file provided.' }, { status: 400 });
    }
    if (!ALLOWED_TYPES.has(file.type)) {
      return NextResponse.json({ error: 'Only JPEG, PNG, or WebP images are allowed.' }, { status: 400 });
    }
    if (file.size === 0 || file.size > MAX_BYTES) {
      return NextResponse.json({ error: 'Image must be under 4 MB.' }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const result = await cloudinary.uploader.upload(
      `data:${file.type};base64,${buffer.toString('base64')}`,
      {
        folder: 'rutta-group/cloudmo-posters',
        resource_type: 'image',
        allowed_formats: ['jpg', 'png', 'webp'],
      }
    );

    return NextResponse.json({ url: result.secure_url }, { status: 201 });
  } catch (err) {
    console.error('POST /api/cloudmo/upload failed:', err);
    return NextResponse.json({ error: 'Image upload failed.' }, { status: 500 });
  }
}