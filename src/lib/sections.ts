export const SITE_SECTIONS = [
  { key: 'haya-structures', label: 'Haya Structures', href: '/haya-structures' },
  { key: 'haya-feeds', label: 'Haya Feeds', href: '/haya-feeds' },
  { key: 'meraki-ranch', label: 'Meraki Ranch', href: '/meraki-ranch' },
  { key: 'cloudmore-collections', label: 'CloudMore Collections', href: '/cloudmore-collections' },
  { key: 'mr-universe', label: 'Mr. Universe (Main)', href: '/mr-universe' },
  { key: 'venetia', label: 'Venetia Desk', href: '/mr-universe/venetia' },
  { key: 'art-for-you', label: 'Art4U', href: '/art-for-you' },
] as const;

export type SiteSectionKey = (typeof SITE_SECTIONS)[number]['key'];
