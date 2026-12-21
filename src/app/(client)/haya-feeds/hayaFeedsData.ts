export const ANIMAL_TYPES = [
  'Dairy',
  'Beef',
  'Poultry',
  'Pigs',
  'Goats & Sheep',
  'Fish',
] as const;

export type FeedProductItem = {
  id: string;
  name: string;
  animalType: string;
  description: string;
  pricePerBag: number;
  bagSizeKg: number;
  proteinPct: number | null;
  imageUrl: string | null;
  inStock: boolean;
  sortOrder: number;
};

export function formatKes(amount: number): string {
  return `KES ${amount.toLocaleString('en-KE')}`;
}