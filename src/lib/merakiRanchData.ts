export type MerakiSectionKind = 'category' | 'crop' | 'feed' | 'utility';

export type MerakiRanchItem = {
  slug: string;
  title: string;
  section: MerakiSectionKind;
  groupLabel: 'Crops & Feeds' | 'Livestock' | 'Circular Operations';
  tagline: string;
  location: string;
  priceKes: number;
  unitLabel: string;
  inStock: boolean;
  coverImage: string;
  gallery: string[];
  story: string;
  varietiesOrNotes: string[];
  cycleStages: string[];
};

export const MERAKI_SEED_ITEMS: MerakiRanchItem[] = [
  {
    slug: 'bananas',
    title: 'Bananas',
    section: 'crop',
    groupLabel: 'Crops & Feeds',
    tagline: 'Cooking & ripe dessert bananas rooted in Kagera',
    location: 'Kagera Province, Northern Tanzania (family plots & expansion land)',
    priceKes: 1200,
    unitLabel: 'bunch / supply lot',
    inStock: true,
    coverImage: 'https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?auto=format&fit=crop&w=1200&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1603833665858-e61d17a86224?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1528825871115-3581a5387919?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1464226184884-fa280b87c399?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=900&q=80',
    ],
    story:
      'Bananas are our existing foundation on the land. We manage both green cooking bananas (matoke/plantain-style staples) and sweet ripe varieties for fresh trade, while routing pseudostems, leaves, and trimmings into livestock fodder and mulch.',
    varietiesOrNotes: [
      'Green edible cooking bananas (harvested firm for steaming, roasting, and mash)',
      'Ripe dessert bananas (ripened for fresh table trade and value-add packs)',
      'Stalks, leaves, and peelings cycled into feed & compost',
    ],
    cycleStages: [
      '1. Sucker & corm selection (disease-free planting material & spacing)',
      '2. Pit preparation, organic manure & mulch layering',
      '3. Desuckering, pruning & moisture management',
      '4. Bunch propping, bagging & staggered harvest',
      '5. Post-harvest sorting (green vs. ripe) & residue return to loop',
    ],
  },
  {
    slug: 'feeds',
    title: 'Feeds & Fodder',
    section: 'feed',
    groupLabel: 'Crops & Feeds',
    tagline: 'On-farm forage, banana stalks & processed rations',
    location: 'Kagera Province, Northern Tanzania',
    priceKes: 850,
    unitLabel: 'sack / bale',
    inStock: true,
    coverImage: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1200&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1625246333195-78d9c38ad449?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1516253593875-bd7ba052fbc5?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1464226184884-fa280b87c399?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=900&q=80',
    ],
    story:
      'Designed to cut external feed costs by pairing cultivated forage with crop by-products and treated organic inputs.',
    varietiesOrNotes: ['Chopped banana stalks', 'Maize stover & silage', 'Mineral & bran blends'],
    cycleStages: ['Harvest residue', 'Chop & wilt', 'Store dry', 'Allocate by herd group'],
  },
  {
    slug: 'crops',
    title: 'Avocado, Coffee & Tea',
    section: 'crop',
    groupLabel: 'Crops & Feeds',
    tagline: 'Phased orchard expansion alongside existing bananas',
    location: 'Kagera Province, Northern Tanzania',
    priceKes: 1500,
    unitLabel: 'crate / lot',
    inStock: true,
    coverImage: 'https://images.unsplash.com/photo-1523049673857-eb18f1d7b578?auto=format&fit=crop&w=1200&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1523049673857-eb18f1d7b578?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1464226184884-fa280b87c399?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1603833665858-e61d17a86224?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1528825871115-3581a5387919?auto=format&fit=crop&w=900&q=80',
    ],
    story:
      'Starting with avocado trees this year, scaling coffee blocks, and reserving tea for micro-zones where altitude and space fit.',
    varietiesOrNotes: ['Grafted avocado trees', 'Parchment/cherry coffee', 'Optional tea plots'],
    cycleStages: ['Soil prep', 'Transplant', 'Canopy care', 'Selective harvest'],
  },
  {
    slug: 'circular-loop',
    title: 'Biodigester, Solar & Borehole',
    section: 'utility',
    groupLabel: 'Circular Operations',
    tagline: 'Zero-waste energy, water pumping & bio-slurry cycle',
    location: 'Kagera Province, Northern Tanzania',
    priceKes: 0,
    unitLabel: 'ESG infrastructure',
    inStock: true,
    coverImage: 'https://images.unsplash.com/photo-1509391366360-2e959784a276?auto=format&fit=crop&w=1200&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1509391366360-2e959784a276?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1464226184884-fa280b87c399?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1625246333195-78d9c38ad449?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1516253593875-bd7ba052fbc5?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?auto=format&fit=crop&w=900&q=80',
    ],
    story:
      'Manure feeds biodigesters for cooking/brooding energy while bioslurry returns to bananas and orchards; solar supports pumping.',
    varietiesOrNotes: ['Borehole & solar pump', 'Biodigester gas line', 'Bioslurry fertigation'],
    cycleStages: ['Collect manure', 'Anaerobic digest', 'Power & warm', 'Return slurry'],
  },
];
