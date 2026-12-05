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

export const INITIAL_STORE_ITEMS: CloudMoreStoreItem[] = [
  {
    id: 'cm-app-1',
    title: 'Heavyweight Boxy Graphic Tee',
    category: 'Apparel',
    subCategory: 'T-shirts',
    condition: 'New',
    price: 25,
    stock: 8,
    description: '280gsm combed cotton tee with relaxed drop shoulders and crisp chest print.',
    aspectRatio: '3:4',
  },
  {
    id: 'cm-app-2',
    title: 'Structured 6-Panel Cotton Cap',
    category: 'Apparel',
    subCategory: 'Caps',
    condition: 'New',
    price: 18,
    stock: 6,
    description: 'Adjustable strapback cap in washed twill with subtle tonal embroidery.',
    aspectRatio: '3:4',
  },
  {
    id: 'cm-app-3',
    title: 'Knit Balaclava Ski Mask',
    category: 'Apparel',
    subCategory: 'Ski masks',
    condition: 'New',
    price: 20,
    stock: 10,
    description: 'Soft ribbed cold-weather ski mask designed for comfortable everyday fit.',
    aspectRatio: '3:4',
  },
  {
    id: 'cm-cons-1',
    title: 'Archive Designer Overshirt',
    category: 'Consignments',
    subCategory: 'Designers',
    condition: 'Verified Consignment',
    price: 95,
    stock: 1,
    description: 'Authenticated consignment designer piece in great condition with clean hardware.',
    aspectRatio: '3:4',
  },
  {
    id: 'cm-cons-2',
    title: 'Vintage Brass Tabletop Compass',
    category: 'Consignments',
    subCategory: 'Antiques',
    condition: 'Verified Consignment',
    price: 65,
    stock: 2,
    description: 'Classic antique brass piece with natural patina for display or collection.',
    aspectRatio: '3:4',
  },
  {
    id: 'cm-acc-1',
    title: 'Retro Acetate Spectacle Frames',
    category: 'Accessories',
    subCategory: 'Spectacles',
    condition: 'New',
    price: 35,
    stock: 5,
    description: 'Lightweight clear-lens frames with reinforced hinges and protective case.',
    aspectRatio: '3:4',
  },
  {
    id: 'cm-acc-2',
    title: 'Crossbody Utility Sling Bag',
    category: 'Accessories',
    subCategory: 'Bags',
    condition: 'New',
    price: 42,
    stock: 4,
    description: 'Water-resistant everyday bag with organized zip pockets and adjustable strap.',
    aspectRatio: '3:4',
  },
  {
    id: 'cm-acc-3',
    title: 'Stainless Curb Chain & Ring Set',
    category: 'Accessories',
    subCategory: 'Jewelry',
    condition: 'New',
    price: 30,
    stock: 7,
    description: 'Tarnish-resistant polished jewelry set built for daily wear.',
    aspectRatio: '3:4',
  },
];