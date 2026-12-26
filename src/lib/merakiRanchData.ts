export const CATEGORIES = [
  { slug: 'bananas', title: 'Bananas', group: 'Crops' },
  { slug: 'coffee', title: 'Coffee', group: 'Crops' },
  { slug: 'avocados', title: 'Avocados', group: 'Crops' },
  { slug: 'ankole-cows', title: 'Ankole Cows & Hybrids', group: 'Livestock' },
  { slug: 'dairy-animals', title: 'Dairy Animals', group: 'Livestock' },
  { slug: 'sheep', title: 'Sheep', group: 'Livestock' },
  { slug: 'goats', title: 'Goats', group: 'Livestock' },
  { slug: 'chicken', title: 'Chicken', group: 'Poultry' },
  { slug: 'ducks', title: 'Ducks', group: 'Poultry' },
  { slug: 'guinea-fowl', title: 'Guinea Fowl', group: 'Poultry' },
  { slug: 'eggs', title: 'Eggs', group: 'Poultry' },
  { slug: 'feeds', title: 'Feeds & Fodder', group: 'Feeds' },
];

export type MerakiItem = {
  slug: string;
  tagline: string;
  story: string;
  imageUrl: string | null;
  galleryUrls: string[];
  varietyNames: string[];
  cycleSteps: string[];
  unitLabel: string;
  priceKes: number;
  inStock: boolean;
};