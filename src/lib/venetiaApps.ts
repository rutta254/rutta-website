export type VenetiaApp = {
  slug: string;
  name: string;
  logo: string;
  priceKes: number;
  billing: string;
  shortDesc: string;
  description: string;
  platforms: ('Android' | 'iOS' | 'Windows' | 'macOS' | 'Web')[];
  installSteps: string[];
};

export const VENETIA_APPS: VenetiaApp[] = [
  {
    slug: 'telegram-plus-pass',
    name: 'Telegram Workspace Pass',
    logo: '✈️',
    priceKes: 650,
    billing: 'Monthly seat',
    shortDesc: 'Official subscription & channel workflow pack for power users.',
    description:
      'Designed for community managers and creators running multi-channel broadcasts, pinned guides, and bot-assisted onboarding.',
    platforms: ['Android', 'iOS', 'Windows', 'macOS'],
    installSteps: [
      'Complete checkout to receive your activation instructions.',
      'Open the official Telegram app from your device store.',
      'Apply the subscription/workspace pass and verify active perks.',
    ],
  },
  {
    slug: 'spotify-family-seat',
    name: 'Spotify Family Member Seat',
    logo: '🎵',
    priceKes: 450,
    billing: '30-day cycle',
    shortDesc: 'Authorized household member invite for shared audio plans.',
    description:
      'Adds an eligible member profile to a managed household/family plan with offline downloads and ad-free listening.',
    platforms: ['Android', 'iOS', 'Windows', 'macOS', 'Web'],
    installSteps: [
      'Confirm your billing region matches the plan invite.',
      'Accept the official invite link in your vault.',
      'Sign in with your own account to keep playlists private.',
    ],
  },
  {
    slug: 'cloud-notes-pro',
    name: 'CloudNotes Pro Suite',
    logo: '🗂️',
    priceKes: 1200,
    billing: 'Annual license',
    shortDesc: 'Encrypted cross-device notes, templates, and PDF exports.',
    description:
      'Sync research briefs, client checklists, and markdown drafts across mobile and desktop with instant search.',
    platforms: ['Android', 'iOS', 'Windows', 'macOS'],
    installSteps: [
      'Download CloudNotes from your platform store.',
      'Enter the license key delivered in your order receipt.',
      'Enable cloud sync to back up existing notebooks.',
    ],
  },
  {
    slug: 'media-trim-studio',
    name: 'ClipCraft Mobile Studio',
    logo: '🎬',
    priceKes: 900,
    billing: 'One-time pass',
    shortDesc: '9:16 short-form captions, LUTs, and export presets.',
    description:
      'Built for TikTok, Reels, and Shorts creators who need fast batch exports without watermarks.',
    platforms: ['Android', 'iOS'],
    installSteps: [
      'Install ClipCraft from Google Play or the App Store.',
      'Restore purchases using your redeemed voucher code.',
      'Import the Venetia preset pack from your vault.',
    ],
  },
  {
    slug: 'dns-shield-pass',
    name: 'NetGuard DNS Pass',
    logo: '🛡️',
    priceKes: 550,
    billing: 'Monthly seat',
    shortDesc: 'Tracker blocking and private DNS profiles for mobile/desktop.',
    description:
      'Reduces ad clutter and malicious domains across browsers and apps using verifiable profile configs.',
    platforms: ['Android', 'iOS', 'Windows', 'macOS'],
    installSteps: [
      'Open Network / VPN & DNS settings on your device.',
      'Apply the assigned profile or private DNS endpoint.',
      'Run a quick connection check to confirm active filtering.',
    ],
  },
  {
    slug: 'archive-sync-kit',
    name: 'VaultSync Desktop Kit',
    logo: '📦',
    priceKes: 1500,
    billing: 'Annual license',
    shortDesc: 'Automated checksum backups for project folders and media.',
    description:
      'Keeps local client deliverables mirrored to object storage with incremental snapshots and restore logs.',
    platforms: ['Windows', 'macOS'],
    installSteps: [
      'Run the signed installer for Windows or macOS.',
      'Bind your target folder and storage bucket credentials.',
      'Schedule your first verification backup.',
    ],
  },
  {
    slug: 'caption-forge-web',
    name: 'CaptionForge Web Pass',
    logo: '✍️',
    priceKes: 750,
    billing: 'Monthly seat',
    shortDesc: 'Browser-based script outlining, hooks, and SRT subtitle tools.',
    description:
      'Turn raw video notes into structured captions and exportable subtitle files directly in your browser.',
    platforms: ['Web'],
    installSteps: [
      'Open the workspace link inside your buyer vault.',
      'Sign in with the email used at checkout.',
      'Create a project and export SRT or TXT files.',
    ],
  },
];