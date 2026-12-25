export type AdminSlideConfig = {
  platform: 'tiktok' | 'instagram';
  mediaType: 'animation' | 'image' | 'video';
  videoUrl: string;
  imageUrl: string;
};

export type CloudMoreSlidesState = {
  tiktok: AdminSlideConfig;
  instagram: AdminSlideConfig;
};

export type AdminCloudMoreProduct = {
  id: string;
  title: string;
  price: number;
  category: 'Apparel' | 'Consignments' | 'Accessories' | string;
  subCategory?: string | null;
  description: string;
  imageUrl?: string | null;
  itemsRemaining: number;
  minOrder?: string | null;
};

export type AdminCloudMoreOrder = {
  id: string;
  orderCode: string;
  productId: string;
  productTitle: string;
  unitPrice: number;
  quantity: number;
  totalPrice: number;
  buyerName: string;
  buyerContact: string;
  notes?: string | null;
  status: string;
  createdAt: string;
};

export type AdminSectionId =
  | 'haya-structures'
  | 'haya-feeds'
  | 'meraki-ranch'
  | 'cloudmore'
  | 'mr-universe'
  | 'art4u';

export type AdminSlideItem = {
  id: AdminSectionId;
  title: string;
  subtitle: string;
  href: string;
  adminHref?: string;
  accentCard: string;
  accentBadge: string;
  accentText: string;
  accentBtn: string;
};

export const ADMIN_SLIDES: AdminSlideItem[] = [
  {
    id: 'haya-structures',
    title: 'Haya Structures',
    subtitle: 'Civil & structural engineering tools, analysis & projects',
    href: '/haya-structures',
    adminHref: '/haya-structures/admin',
    accentCard: 'border-blue-500/30 hover:border-blue-400',
    accentBadge: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
    accentText: 'text-blue-400',
    accentBtn: 'bg-blue-500 hover:bg-blue-400 text-slate-950',
  },
  {
    id: 'haya-feeds',
    title: 'Haya Feeds',
    subtitle: 'Feed formulations, nutrition & agricultural supply operations',
    href: '/admin/feeds',
    accentCard: 'border-teal-500/30 hover:border-teal-400',
    accentBadge: 'bg-teal-500/15 text-teal-300 border-teal-500/30',
    accentText: 'text-teal-400',
    accentBtn: 'bg-teal-500 hover:bg-teal-400 text-slate-950',
  },
  {
    id: 'meraki-ranch',
    title: 'Meraki Ranch',
    subtitle: 'Category imagery, utility toggles, orders & client messages',
    href: '/admin/meraki-ranch',
    accentCard: 'border-emerald-500/30 hover:border-emerald-400',
    accentBadge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    accentText: 'text-emerald-400',
    accentBtn: 'bg-emerald-500 hover:bg-emerald-400 text-slate-950',
  },
  {
    id: 'cloudmore',
    title: 'CloudMore',
    subtitle: 'Apparel, consignments storefront & 9:16 social slides',
    href: '/admin/cloudmore',
    accentCard: 'border-fuchsia-500/30 hover:border-fuchsia-400',
    accentBadge: 'bg-fuchsia-500/15 text-fuchsia-300 border-fuchsia-500/30',
    accentText: 'text-fuchsia-400',
    accentBtn: 'bg-fuchsia-500 hover:bg-fuchsia-400 text-slate-950',
  },
  {
    id: 'mr-universe',
    title: 'Mr.Universe',
    subtitle: 'CloudMore streaming, TeraBox links & client requests',
    href: '/admin/mr-universe',
    accentCard: 'border-amber-500/30 hover:border-amber-400',
    accentBadge: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    accentText: 'text-amber-400',
    accentBtn: 'bg-amber-500 hover:bg-amber-400 text-slate-950',
  },
  {
    id: 'art4u',
    title: 'Art4U',
    subtitle: 'Curated artworks, music videos, series & stills (Ruta Made It)',
    href: '/art-for-you',
    adminHref: '/admin/art-for-you',
    accentCard: 'border-rose-500/30 hover:border-rose-400',
    accentBadge: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    accentText: 'text-rose-400',
    accentBtn: 'bg-rose-500 hover:bg-rose-400 text-slate-950',
  },
];

export const DEFAULT_SLIDES_STATE: CloudMoreSlidesState = {
  tiktok: { platform: 'tiktok', mediaType: 'animation', videoUrl: '', imageUrl: '' },
  instagram: { platform: 'instagram', mediaType: 'animation', videoUrl: '', imageUrl: '' },
};

export const MAX_INLINE_IMAGE_BYTES = 2 * 1024 * 1024;
