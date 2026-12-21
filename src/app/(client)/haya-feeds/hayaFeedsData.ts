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

/*
  PAGE CONTENT
  Everything the visitor reads on the Haya Feeds page is here.
  The text below is a DRAFT. Edit it so it is true for Haya Feeds.
  Leave a value as '' to hide that item on the page.
*/
export const HAYA_FEEDS_CONTENT = {
  about: {
    heading: 'Who we are',
    paragraphs: [
      'Haya Feeds is the animal nutrition business of Rutta Group, part of the Haya Group alongside Haya Structures and Meraki Ranch. We supply feeds for farmers who want healthy animals, steady production and fair prices.',
      'We connect the farm to the feed bag. We choose the ingredients, formulate rations for each type of animal and growth stage, and supply farmers with clear information on what is in every bag.',
    ],
  },

  whatWeDo: {
    heading: 'What we deal with',
    items: [
      {
        title: 'Complete feeds for every animal',
        text: 'Feeds for dairy and beef cattle, poultry, pigs, goats and sheep, and fish.',
      },
      {
        title: 'Clear nutrition information',
        text: 'Bag size and protein content are shown on every product, so farmers can compare and choose with confidence.',
      },
      {
        title: 'Reliable supply',
        text: 'Regular and bulk supply for farms of different sizes, with delivery arranged directly with you.',
      },
      {
        title: 'Practical farmer support',
        text: 'Help choosing the right feed for the animal, the stage and the budget.',
      },
    ],
  },

  production: {
    heading: 'Where and how we produce',
    // Example: 'Our feeds are produced in Ruiru, Kiambu County, Kenya.'
    locationLine: '',
    intro:
      'Good feed starts with good ingredients and careful handling. Every batch follows the same steps from the raw materials to the delivered bag.',
    steps: [
      {
        title: 'Sourcing',
        text: 'We select ingredients for quality and consistency.',
      },
      {
        title: 'Formulation',
        text: 'Each ration is balanced for the animal and its growth stage.',
      },
      {
        title: 'Mixing and bagging',
        text: 'Ingredients are mixed evenly and packed in clearly labelled bags.',
      },
      {
        title: 'Quality checks',
        text: 'Feeds are checked before they leave us.',
      },
      {
        title: 'Delivery',
        text: 'Orders are confirmed with you and delivered to your farm or collection point.',
      },
    ],
  },

  sdg: {
    heading: 'Aligned with the Sustainable Development Goals',
    intro:
      'Our work supports the United Nations Sustainable Development Goals in the following ways.',
    goals: [
      {
        number: 2,
        name: 'Zero Hunger',
        color: '#DDA63A',
        text: 'We aim to help farmers raise healthier animals and produce more milk, meat, eggs and fish for their communities.',
      },
      {
        number: 8,
        name: 'Decent Work and Economic Growth',
        color: '#A21942',
        text: 'We aim to support farm incomes and create jobs in feed production, supply and delivery.',
      },
      {
        number: 12,
        name: 'Responsible Consumption and Production',
        color: '#BF8B2E',
        text: 'We aim to make careful use of ingredients, reduce waste and give farmers the information they need to feed efficiently.',
      },
      {
        number: 13,
        name: 'Climate Action',
        color: '#3F7E44',
        text: 'We aim to support better feeding practices that help farms produce more with less waste.',
      },
    ],
  },

  investment: {
    heading: 'Invest in Haya Feeds',
    intro:
      'Haya Feeds is growing, and we welcome partners who share our commitment to practical, sustainable agriculture.',
    // Example: 'Operating since 2024, supplying farmers across Kiambu County.'
    stage: '',
    // Add a value to show a figure, for example 'Years operating' -> '2'.
    stats: [
      { label: 'Years operating', value: '' },
      { label: 'Farmers supplied', value: '' },
      { label: 'Monthly production', value: '' },
      { label: 'Counties served', value: '' },
    ],
    aims: [
      'Grow production capacity to meet rising demand from farmers.',
      'Reach more farmers in more counties with reliable supply.',
      'Keep improving feed quality and nutrition information.',
      'Support farmers with advice and easy ordering.',
    ],
    opportunities: [
      {
        title: 'Production capacity',
        text: 'Equipment and facilities to produce more feed, more consistently.',
      },
      {
        title: 'Distribution reach',
        text: 'Storage, transport and agent networks to serve more farmers.',
      },
      {
        title: 'Quality and testing',
        text: 'Laboratory testing and quality systems for every batch.',
      },
      {
        title: 'Digital ordering',
        text: 'Online ordering and farmer support tools to make buying simple.',
      },
    ],
    // Public email for investor enquiries. Leave '' to hide the button.
    contactEmail: '',
  },
};