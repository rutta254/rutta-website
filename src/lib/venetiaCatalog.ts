export const VENETIA_CATEGORIES = [
  'apps',
  'accounts',
  'documents',
  'writing',
  'forex',
  'cloud',
] as const;

export type VenetiaCategory = (typeof VENETIA_CATEGORIES)[number];

export type VenetiaPlatform = 'Android' | 'iOS' | 'Windows' | 'macOS' | 'Web';

export type VenetiaDeliveryChannel = 'whatsapp' | 'email' | 'telegram';

export type VenetiaListing = {
  id: string;
  slug: string;
  category: VenetiaCategory;
  name: string;
  logo: string;
  priceKes: number;
  billing: string;
  shortDesc: string;
  description: string;
  platforms: VenetiaPlatform[];
  installSteps: string[];
  deliveryNote: string;
};

export const CATEGORY_LABELS: Record<VenetiaCategory, { badge: string; title: string }> = {
  apps: { badge: 'Toggle 1', title: 'Premium Apps' },
  accounts: { badge: 'Toggle 2', title: 'Premium Accounts' },
  documents: { badge: 'Toggle 3', title: 'Documents' },
  writing: { badge: 'Toggle 4', title: 'Writing Tools' },
  forex: { badge: 'Toggle 5', title: 'Forex' },
  cloud: { badge: 'Toggle 6', title: 'Cloud' },
};

export const DEFAULT_VENETIA_LISTINGS: VenetiaListing[] = [
  {
    id: 'app-1',
    slug: 'telegram-workspace-pass',
    category: 'apps',
    name: 'Telegram Workspace Pass',
    logo: '✈️',
    priceKes: 650,
    billing: 'Monthly seat',
    shortDesc: 'Channel & bot workflow pack for creators.',
    description: 'Managed workspace guidance and broadcast templates for Telegram operators.',
    platforms: ['Android', 'iOS', 'Windows', 'macOS'],
    installSteps: [
      'Submit your preferred delivery contact (WhatsApp, Email, or Telegram).',
      'Install the official Telegram client from your app store.',
      'Follow the activation steps sent to your delivery channel.',
    ],
    deliveryNote: 'Delivered to your selected WhatsApp, Email, or Telegram handle.',
  },
  {
    id: 'app-2',
    slug: 'clipcraft-studio',
    category: 'apps',
    name: 'ClipCraft Mobile Studio',
    logo: '🎬',
    priceKes: 900,
    billing: 'One-time pass',
    shortDesc: '9:16 templates, LUTs, and caption presets.',
    description: 'Short-form editing presets built for TikTok, Reels, and YouTube Shorts.',
    platforms: ['Android', 'iOS'],
    installSteps: [
      'Download ClipCraft from Google Play or the App Store.',
      'Import the preset bundle sent via your chosen channel.',
      'Verify export resolution before publishing.',
    ],
    deliveryNote: 'Preset pack dispatched after order logging.',
  },
  {
    id: 'acc-1',
    slug: 'spotify-family-seat',
    category: 'accounts',
    name: 'Spotify Family Member Seat',
    logo: '🎵',
    priceKes: 450,
    billing: '30-day cycle',
    shortDesc: 'Household member invite for shared audio plans.',
    description: 'Authorized member slot allocation under a family-managed subscription.',
    platforms: ['Android', 'iOS', 'Windows', 'macOS', 'Web'],
    installSteps: [
      'Provide your email or Telegram username for the invite.',
      'Accept the household invitation before it expires.',
      'Confirm your profile region matches the plan.',
    ],
    deliveryNote: 'Invite instructions sent to your chosen channel.',
  },
  {
    id: 'doc-1',
    slug: 'cloud-sops-bundle',
    category: 'documents',
    name: 'Cloud & Ops SOP Bundle',
    logo: '📄',
    priceKes: 1200,
    billing: 'File pack',
    shortDesc: 'Runbooks, checklists, and handover templates.',
    description: 'Editable documentation templates for deployments, audits, and client briefs.',
    platforms: ['Web', 'Windows', 'macOS'],
    installSteps: [
      'Choose Email or Telegram for direct file delivery.',
      'Download the archive and open the index sheet.',
      'Customize fields for your project.',
    ],
    deliveryNote: 'Instant link or attachment via Email/Telegram.',
  },
  {
    id: 'wrt-1',
    slug: 'editorial-draft-kit',
    category: 'writing',
    name: 'Editorial Workspace Kit',
    logo: '✍️',
    priceKes: 1500,
    billing: '30-day pass',
    shortDesc: 'Outlines, style sheets, and revision trackers.',
    description: 'Structured writing tools for research briefs, articles, and client reports.',
    platforms: ['Web', 'Windows', 'macOS'],
    installSteps: [
      'Enter your delivery contact on the item page.',
      'Open the workspace invite or template copy link.',
      'Duplicate into your active writing folder.',
    ],
    deliveryNote: 'Sent to your WhatsApp, Email, or Telegram.',
  },
  {
    id: 'fx-1',
    slug: 'session-alerts-pack',
    category: 'forex',
    name: 'FX Session Alert Pack',
    logo: '📈',
    priceKes: 1100,
    billing: 'Monthly',
    shortDesc: 'London/NY open trackers & journal sheets.',
    description: 'Market session checklists and webhook routing guides for Telegram/Discord.',
    platforms: ['Web', 'Android', 'iOS'],
    installSteps: [
      'Provide your Telegram handle or email.',
      'Copy the journal spreadsheet and alert format.',
      'Test webhook delivery before live sessions.',
    ],
    deliveryNote: 'Delivered via Telegram or Email.',
  },
  {
    id: 'cld-1',
    slug: 'r2-proxy-blueprint',
    category: 'cloud',
    name: 'Stream Proxy Blueprint',
    logo: '☁️',
    priceKes: 2200,
    billing: 'Repo kit',
    shortDesc: 'Bucket routing & Range-header notes.',
    description: 'Reference configuration for masked media endpoints and Next.js App Router.',
    platforms: ['Web', 'Windows', 'macOS'],
    installSteps: [
      'Submit your Email or Git/Telegram handle.',
      'Review environment variables and bucket CORS rules.',
      'Run local typegen and build checks.',
    ],
    deliveryNote: 'Delivered to your selected contact channel.',
  },
];