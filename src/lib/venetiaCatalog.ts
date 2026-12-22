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
export type VenetiaDeliveryChannel = 'whatsapp' | 'telegram' | 'email';

export type VenetiaListing = {
  id: string;
  slug: string;
  category: VenetiaCategory;
  name: string;
  logo: string;
  imageUrl?: string | null;
  priceKes: number;
  billing: string;
  shortDesc: string;
  description: string;
  platforms: VenetiaPlatform[];
  installSteps: string[];
  deliveryNote: string;
};

export const VENETIA_STORAGE_KEY = 'venetia_listings_v1';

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
    id: 'apps-1',
    slug: 'telegram-workspace-pass',
    category: 'apps',
    name: 'Telegram Workspace Pass',
    logo: '✈️',
    imageUrl: null,
    priceKes: 650,
    billing: 'Monthly seat',
    shortDesc: 'Channel & bot workflow pack for creators.',
    description: 'Official workspace setup, pinned broadcast templates, and delivery guides.',
    platforms: ['Android', 'iOS', 'Windows', 'macOS'],
    installSteps: [
      'Select your delivery channel (WhatsApp, Telegram, or Email) and submit.',
      'Install the official Telegram client from your device store.',
      'Apply the activation guide sent to your delivery contact.',
    ],
    deliveryNote: 'Delivered to your WhatsApp, Telegram username, or Email.',
  },
  {
    id: 'apps-2',
    slug: 'spotify-family-seat',
    category: 'apps',
    name: 'Spotify Family Seat Pass',
    logo: '🎵',
    imageUrl: null,
    priceKes: 450,
    billing: '30-day cycle',
    shortDesc: 'Household member invite for shared audio plans.',
    description: 'Authorized member allocation for managed family/household audio plans.',
    platforms: ['Android', 'iOS', 'Windows', 'macOS', 'Web'],
    installSteps: [
      'Share your email or Telegram handle for the invite.',
      'Accept the household invitation before it expires.',
      'Confirm your region matches the active subscription.',
    ],
    deliveryNote: 'Invite instructions sent to your chosen channel.',
  },
  {
    id: 'apps-3',
    slug: 'clipcraft-studio',
    category: 'apps',
    name: 'ClipCraft Mobile Studio',
    logo: '🎬',
    imageUrl: null,
    priceKes: 900,
    billing: 'One-time pass',
    shortDesc: '9:16 templates, LUTs, and caption presets.',
    description: 'Short-form editing packs built for Reels, TikTok, and vertical promos.',
    platforms: ['Android', 'iOS'],
    installSteps: [
      'Download ClipCraft from Google Play or the App Store.',
      'Import the preset bundle sent via your delivery channel.',
      'Verify frame rate and export settings.',
    ],
    deliveryNote: 'Preset bundle dispatched after checkout.',
  },
  {
    id: 'apps-4',
    slug: 'cloudnotes-pro',
    category: 'apps',
    name: 'CloudNotes Pro Suite',
    logo: '🗂️',
    imageUrl: null,
    priceKes: 1200,
    billing: 'Annual license',
    shortDesc: 'Encrypted notes, checklists, and PDF exports.',
    description: 'Cross-device notes and structured templates for client handovers.',
    platforms: ['Android', 'iOS', 'Windows', 'macOS', 'Web'],
    installSteps: [
      'Install CloudNotes on your target device.',
      'Enter the activation key sent to your email or Telegram.',
      'Enable sync to keep notebooks backed up.',
    ],
    deliveryNote: 'License guide delivered to your contact.',
  },
  {
    id: 'apps-5',
    slug: 'netguard-dns-pass',
    category: 'apps',
    name: 'NetGuard DNS Pass',
    logo: '🛡️',
    imageUrl: null,
    priceKes: 550,
    billing: 'Monthly seat',
    shortDesc: 'Tracker filtering & private DNS profiles.',
    description: 'Clean browsing profiles for mobile and desktop devices.',
    platforms: ['Android', 'iOS', 'Windows', 'macOS'],
    installSteps: [
      'Open Network / DNS settings on your device.',
      'Apply the profile instructions sent to your channel.',
      'Confirm filtering is active.',
    ],
    deliveryNote: 'Profile guide sent via WhatsApp, Telegram, or Email.',
  },
  {
    id: 'apps-6',
    slug: 'vaultsync-desktop',
    category: 'apps',
    name: 'VaultSync Desktop Kit',
    logo: '📦',
    imageUrl: null,
    priceKes: 1500,
    billing: 'Annual license',
    shortDesc: 'Automated backups for folders & media.',
    description: 'Checksummed backup routines for project archives and builds.',
    platforms: ['Windows', 'macOS'],
    installSteps: [
      'Download the signed installer from your delivery link.',
      'Configure your target folders and backup schedule.',
      'Run a test restore.',
    ],
    deliveryNote: 'Installer link sent to your selected channel.',
  },
  {
    id: 'apps-7',
    slug: 'captionforge-web',
    category: 'apps',
    name: 'CaptionForge Web Pass',
    logo: '✍️',
    imageUrl: null,
    priceKes: 750,
    billing: 'Monthly seat',
    shortDesc: 'Browser script outliner & SRT exporter.',
    description: 'Turn video notes into captions and subtitle files in your browser.',
    platforms: ['Web'],
    installSteps: [
      'Open the workspace invite from your email or Telegram.',
      'Sign in and create your first project.',
      'Export SRT or TXT files.',
    ],
    deliveryNote: 'Workspace invite sent to your contact.',
  },
  {
    id: 'accounts-1',
    slug: 'truecaller-gold-seat',
    category: 'accounts',
    name: 'Truecaller Gold Allocation',
    logo: '⭐',
    imageUrl: null,
    priceKes: 850,
    billing: 'Term pass',
    shortDesc: 'Caller-ID tier & spam protection setup.',
    description: 'Managed caller-ID plan notes and activation steps.',
    platforms: ['Android', 'iOS'],
    installSteps: [
      'Provide your phone/WhatsApp or email for verification.',
      'Follow the activation steps sent to your channel.',
      'Confirm Gold badge status in-app.',
    ],
    deliveryNote: 'Delivered to your chosen channel.',
  },
  {
    id: 'documents-1',
    slug: 'cloud-sops-bundle',
    category: 'documents',
    name: 'Cloud & Ops SOP Bundle',
    logo: '📄',
    imageUrl: null,
    priceKes: 1200,
    billing: 'File pack',
    shortDesc: 'Runbooks, checklists, and handover docs.',
    description: 'Editable templates for deployments, audits, and client briefs.',
    platforms: ['Web', 'Windows', 'macOS'],
    installSteps: [
      'Choose Email or Telegram for file delivery.',
      'Download the archive and open the index.',
      'Customize fields for your team.',
    ],
    deliveryNote: 'Sent via Email or Telegram.',
  },
  {
    id: 'writing-1',
    slug: 'editorial-draft-kit',
    category: 'writing',
    name: 'Editorial Workspace Kit',
    logo: '📝',
    imageUrl: null,
    priceKes: 1500,
    billing: '30-day pass',
    shortDesc: 'Outlines, style sheets, and trackers.',
    description: 'Structured writing templates for articles and client reports.',
    platforms: ['Web', 'Windows', 'macOS'],
    installSteps: [
      'Enter your delivery contact.',
      'Duplicate the workspace template.',
      'Start drafting.',
    ],
    deliveryNote: 'Delivered to your selected channel.',
  },
  {
    id: 'forex-1',
    slug: 'session-alerts-pack',
    category: 'forex',
    name: 'FX Session Alert Pack',
    logo: '📈',
    imageUrl: null,
    priceKes: 1100,
    billing: 'Monthly',
    shortDesc: 'Session trackers & webhook guides.',
    description: 'Market session checklists and Telegram/Discord routing guides.',
    platforms: ['Web', 'Android', 'iOS'],
    installSteps: [
      'Share your Telegram username or email.',
      'Copy the tracker sheet.',
      'Configure webhook alerts.',
    ],
    deliveryNote: 'Sent via Telegram or Email.',
  },
  {
    id: 'cloud-1',
    slug: 'stream-proxy-blueprint',
    category: 'cloud',
    name: 'Stream Proxy Blueprint',
    logo: '☁️',
    imageUrl: null,
    priceKes: 2200,
    billing: 'Repo kit',
    shortDesc: 'Bucket routing & Range-header notes.',
    description: 'Reference configuration for masked media endpoints in Next.js.',
    platforms: ['Web', 'Windows', 'macOS'],
    installSteps: [
      'Provide your Email or Telegram handle.',
      'Review env vars and CORS rules.',
      'Run typegen and build checks.',
    ],
    deliveryNote: 'Delivered to your contact channel.',
  },
];
