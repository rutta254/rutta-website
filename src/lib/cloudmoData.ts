export type CloudMoMovie = {
  id: string;
  slug: string;
  title: string;
  year: number;
  genre: string;
  duration: string;
  description: string;
  posterUrl: string;
  /** Optional trailer URL (.mp4 or YouTube link) */
  trailerUrl?: string;
  /** Direct .mp4 / HLS stream URL if available for native playback */
  streamUrl?: string;
  /** Your TeraBox share/referral link */
  teraboxUrl: string;
  tags: string[];
};

export const INITIAL_CLOUDMO_MOVIES: CloudMoMovie[] = [
  {
    id: 'cm-01',
    slug: 'interstellar-demo',
    title: 'Sample Sci-Fi Stream',
    year: 2024,
    genre: 'Sci-Fi',
    duration: '2h 18m',
    description:
      'Replace this entry with your own movie metadata, live poster image, trailer, and TeraBox referral link.',
    posterUrl:
      'https://images.unsplash.com/photo-1534447677768-be436bb09401?auto=format&fit=crop&w=800&q=80',
    trailerUrl:
      'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    streamUrl:
      'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
    teraboxUrl: 'https://terabox.com/',
    tags: ['Sci-Fi', 'Featured', 'CloudMo Pick'],
  },
  {
    id: 'cm-02',
    slug: 'cyber-horizon',
    title: 'Cyber Horizon',
    year: 2025,
    genre: 'Action',
    duration: '1h 54m',
    description:
      'A sleek action thriller demo ready to test trailers, bookmarking, progress tracking, and suggested movies.',
    posterUrl:
      'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=800&q=80',
    trailerUrl:
      'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
    streamUrl:
      'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
    teraboxUrl: 'https://terabox.com/',
    tags: ['Action', 'Trending'],
  },
  {
    id: 'cm-03',
    slug: 'deep-orbit',
    title: 'Deep Orbit',
    year: 2025,
    genre: 'Thriller',
    duration: '1h 42m',
    description:
      'Atmospheric space thriller. When you share ?movie=deep-orbit in Telegram, it opens directly here.',
    posterUrl:
      'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=800&q=80',
    trailerUrl:
      'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4',
    streamUrl:
      'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4',
    teraboxUrl: 'https://terabox.com/',
    tags: ['Thriller', 'Sci-Fi'],
  },
];