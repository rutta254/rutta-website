export const INSTAGRAM_HANDLE = 'cloudmore.collections';
export const TIKTOK_HANDLE = 'cloudmore.collections';

export const INSTAGRAM_URL = `https://www.instagram.com/${INSTAGRAM_HANDLE}`;
export const TIKTOK_URL = `https://www.tiktok.com/@${TIKTOK_HANDLE}`;

export type GalleryCategory = 'Apparel' | 'Consignments';
export type SocialPlatform = 'Instagram' | 'TikTok';
export type AspectRatioOption = '3:4' | '9:16';

export type GalleryItem = {
  id: string;
  title: string;
  category: GalleryCategory;
  platform: SocialPlatform;
  tag: string;
  statusLabel: string;
  caption: string;
  imageUrl?: string;
  postUrl?: string;
};

export const OFFERINGS = [
  {
    id: 'about',
    badge: '01 • About',
    title: 'About CloudMore',
    type: 'about' as const,
    accent: 'text-purple-400',
    badgeBg: 'bg-purple-500/10 border-purple-500/20 text-purple-300',
    description:
      'CloudMore is the apparel and consignment arm under Rutta Group. We curate everyday statement pieces, seasonal clothing drops, and authenticated consignment finds for people who care about both style and value.',
    highlights: [] as string[],
  },
  {
    id: 'consignments',
    badge: '02 • What We Deal With:',
    title: 'Consignments & Apparel',
    type: 'consignments' as const,
    accent: 'text-fuchsia-400',
    badgeBg: 'bg-fuchsia-500/10 border-fuchsia-500/20 text-fuchsia-300',
    description:
      'At CloudMore we deal with both thrifted and new apparels and consignment items.',
    highlights: [
      'Apparel: T-shirts, socks, shoes, caps, sweatshirts, jackets, trousers, hoodies, shorts, ski masks',
      'Consignments: collectibles, designers, antiques',
      'Accessories: electronics, bags, jewelry, spectacles',
    ],
  },
];

export type StoreCategory = 'Apparel' | 'Consignments' | 'Accessories';

export const STORE_SUBCATEGORIES: Record<StoreCategory, string[]> = {
  Apparel: [
    'T-shirts',
    'Socks',
    'Shoes',
    'Caps',
    'Sweatshirts',
    'Jackets',
    'Trousers',
    'Hoodies',
    'Shorts',
    'Ski masks',
  ],
  Consignments: [
    'Collectibles',
    'Designers',
    'Antiques',
  ],
  Accessories: [
    'Electronics',
    'Bags',
    'Jewelry',
    'Spectacles',
  ],
};

export type CloudMoreStoreItem = {
  id: string;
  title: string;
  category: StoreCategory;
  subCategory: string;
  condition: 'New' | 'Thrifted' | 'Verified Consignment';
  price: number;
  stock: number;
  description: string;
  imageUrl?: string;
  imageUrls?: string[];
  aspectRatio?: AspectRatioOption;
};

export const INITIAL_STORE_ITEMS: CloudMoreStoreItem[] = [];