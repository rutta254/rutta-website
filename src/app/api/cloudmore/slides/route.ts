import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getIsAdmin } from '@/lib/isAdmin';
import { v2 as cloudinary } from 'cloudinary';

export const dynamic = 'force-dynamic';

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

type PlatformKey = 'tiktok' | 'instagram';

type SlidePayload = {
  platform: PlatformKey;
  mediaType: string;
  videoUrl: string;
  imageUrl: string;
};

const DEFAULTS: Record<PlatformKey, SlidePayload> = {
  tiktok: {
    platform: 'tiktok',
    mediaType: 'animation',
    videoUrl: '',
    imageUrl: '',
  },
  instagram: {
    platform: 'instagram',
    mediaType: 'animation',
    videoUrl: '',
    imageUrl: '',
  },
};

// Vercel rejects request bodies over about 4.5 MB before this code runs, so on the live site
// bigger videos must be added with a link (the videoUrl field) instead of an upload.
const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
const MAX_VIDEO_BYTES = 100 * 1024 * 1024;

function parsePlatform(value: unknown): PlatformKey | null {
  const normalized = String(value || '').toLowerCase();
  if (normalized === 'tiktok' || normalized === 'instagram') {
    return normalized;
  }
  return null;
}

// Only https links are accepted; anything else is dropped.
function cleanUrl(value: unknown): string {
  if (typeof value !== 'string') return '';
  const url = value.trim().slice(0, 2000);
  return url.startsWith('https://') ? url : '';
}

// Public: the store page reads the slides.
export async function GET() {
  try {
    const rows = await prisma.cloudMoreSlide.findMany();
    const result: Record<PlatformKey, SlidePayload> = {
      tiktok: { ...DEFAULTS.tiktok },
      instagram: { ...DEFAULTS.instagram },
    };

    for (const row of rows) {
      const platformKey = parsePlatform(row.platform);
      if (platformKey) {
        result[platformKey] = {
          platform: platformKey,
          mediaType: row.mediaType,
          videoUrl: row.videoUrl ?? '',
          imageUrl: row.imageUrl ?? '',
        };
      }
    }

    return NextResponse.json({ success: true, slides: result });
  } catch (error) {
    console.error('GET /api/cloudmore/slides error:', error);
    return NextResponse.json({ error: 'Failed to load slides' }, { status: 500 });
  }
}

// Admin only: change a slide.
export async function POST(req: Request) {
  try {
    const { isAdmin } = await getIsAdmin();
    if (!isAdmin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const contentType = req.headers.get('content-type') || '';

    let platform: PlatformKey | null = null;
    let mediaType: 'animation' | 'image' | 'video' = 'animation';
    let videoUrl = '';
    let imageUrl = '';
    let file: File | null = null;

    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData();
      platform = parsePlatform(formData.get('platform'));

      const rawMediaType = String(formData.get('mediaType') || '');
      if (
        rawMediaType === 'animation' ||
        rawMediaType === 'image' ||
        rawMediaType === 'video'
      ) {
        mediaType = rawMediaType;
      }

      videoUrl = cleanUrl(formData.get('videoUrl'));
      imageUrl = cleanUrl(formData.get('imageUrl'));

      const maybeFile = formData.get('file');
      if (maybeFile instanceof File && maybeFile.size > 0) {
        file = maybeFile;
      }
    } else {
      const body = await req.json();
      platform = parsePlatform(body?.platform);

      if (
        body?.mediaType === 'animation' ||
        body?.mediaType === 'image' ||
        body?.mediaType === 'video'
      ) {
        mediaType = body.mediaType;
      }
      videoUrl = cleanUrl(body?.videoUrl);
      imageUrl = cleanUrl(body?.imageUrl);
    }

    if (!platform) {
      return NextResponse.json(
        { error: 'Invalid platform. Expected "tiktok" or "instagram".' },
        { status: 400 }
      );
    }

    if (file) {
      if (
        !process.env.CLOUDINARY_CLOUD_NAME ||
        !process.env.CLOUDINARY_API_KEY ||
        !process.env.CLOUDINARY_API_SECRET
      ) {
        console.error('Slide upload: Cloudinary keys are not set.');
        return NextResponse.json({ error: 'Uploads are not set up yet.' }, { status: 503 });
      }

      const isVideo = file.type.startsWith('video/');
      const isImage = file.type.startsWith('image/');

      if (!isVideo && !isImage) {
        return NextResponse.json(
          { error: 'Only video or image files are allowed.' },
          { status: 400 }
        );
      }

      const maxBytes = isVideo ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES;
      if (file.size > maxBytes) {
        return NextResponse.json(
          {
            error: isVideo
              ? 'Video too large. Maximum size is 100MB.'
              : 'Image too large. Maximum size is 4MB.',
          },
          { status: 400 }
        );
      }

      const bytes = await file.arrayBuffer();
      const buffer = Buffer.from(bytes);
      const base64 = `data:${file.type};base64,${buffer.toString('base64')}`;

      // The type is set explicitly and the formats are limited, so Cloudinary
      // refuses anything that is not really a picture or a video.
      const uploadResult = await cloudinary.uploader.upload(base64, {
        folder: `rutta-group/cloudmore/${platform}`,
        public_id: `${platform}_9x16_slide`,
        overwrite: true,
        resource_type: isVideo ? 'video' : 'image',
        allowed_formats: isVideo ? ['mp4', 'webm', 'mov'] : ['jpg', 'png', 'webp', 'gif'],
      });

      if (isVideo) {
        mediaType = 'video';
        videoUrl = uploadResult.secure_url;
        imageUrl = '';
      } else {
        mediaType = 'image';
        imageUrl = uploadResult.secure_url;
        videoUrl = '';
      }
    } else if (videoUrl) {
      mediaType = 'video';
    } else if (imageUrl) {
      mediaType = 'image';
    } else {
      mediaType = 'animation';
    }

    const saved = await prisma.cloudMoreSlide.upsert({
      where: { platform },
      update: {
        mediaType,
        videoUrl: videoUrl || null,
        imageUrl: imageUrl || null,
      },
      create: {
        platform,
        mediaType,
        videoUrl: videoUrl || null,
        imageUrl: imageUrl || null,
      },
    });

    return NextResponse.json({ success: true, slide: saved });
  } catch (error) {
    console.error('POST /api/cloudmore/slides error:', error);
    return NextResponse.json(
      { error: 'Failed to save slide media' },
      { status: 500 }
    );
  }
}