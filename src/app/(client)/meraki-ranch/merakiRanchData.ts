export type RanchTopicItem = {
  id: string;
  group: 'Crops & Feed' | 'Animals & Poultry' | 'Circular & Utilities';
  name: string;
  summary: string;
  roleInRanch: string;
};

export const MERAKI_ABOUT_DATA = {
  badge: 'Section 01 • About Meraki Ranch',
  title: 'Meraki Ranch',
  tagline: 'ESG-Aligned Circular Ranch & Produce Enterprise • Kagera, Northern Tanzania',
  // Swap this demo image URL anytime or connect your own uploaded image URL
  backgroundImageUrl:
    'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1600&q=80',
  backgroundOpacityClass: 'opacity-20',
  storyParagraphs: [
    'Meraki Ranch is a pre-launch agribusiness brand under Rutta Group—standing alongside Haya Structures and Haya Feeds—with a clear vision to trade ranch produce and operate within the ESG agenda in Kagera province, northern Tanzania.',
    'We are starting from our home/family farming roots in Kagera where my mother cares for the land. Right now, the project has not started full operations yet: what we have on the ground is the land and planted bananas, while the animals, full funding, and major infrastructure are still ahead of us.',
    'Our plan is to build step by step and scale onto larger land over time—turning Meraki Ranch into a self-sustaining circular enterprise where crops feed animals, waste powers energy and fertilizer, and produce reaches market.',
  ],
};

export const RANCH_TOPICS: RanchTopicItem[] = [
  // Crops & Feed
  {
    id: 'bananas',
    group: 'Crops & Feed',
    name: 'Bananas (Already Planted)',
    summary: 'Existing banana plantings on the land plus banana stalks used for animal feed.',
    roleInRanch: 'Provides an immediate agricultural base on the land and supplies stalks/biomass for feed and soil mulching.',
  },
  {
    id: 'avocados',
    group: 'Crops & Feed',
    name: 'Avocado Trees (Starting This Year)',
    summary: 'Plan to plant several avocado trees this year as our first new expansion step.',
    roleInRanch: 'Builds long-term orchard value and sustainable produce trade.',
  },
  {
    id: 'coffee-tea',
    group: 'Crops & Feed',
    name: 'Coffee & Optional Tea',
    summary: 'Coffee cultivation for produce trade, and tea if land and space allow.',
    roleInRanch: 'Diversifies cash and trade crops across suitable zones in Kagera.',
  },
  {
    id: 'maize-stalks-feed',
    group: 'Crops & Feed',
    name: 'On-Site Feeds (Banana & Maize Stalks)',
    summary: 'Producing feeds on the farm—including banana stalks and maize stalks—for ranch animals.',
    roleInRanch: 'Keeps feed costs low and supports internal livestock nutrition.',
  },

  // Animals & Poultry
  {
    id: 'ankole-dairy-cows',
    group: 'Animals & Poultry',
    name: 'Ankole Cows, Mixed Breeds & Dairy Cows',
    summary: 'Hardy Ankole cattle (including mixed breeds) alongside dairy cows.',
    roleInRanch: 'Supports milk/produce, herd resilience, and manure for energy and fertilizer.',
  },
  {
    id: 'poultry',
    group: 'Animals & Poultry',
    name: 'Poultry: Chickens, Guinea Fowls & Ducks',
    summary: 'Multi-bird poultry program covering chickens (including eggs), guinea fowls, and ducks.',
    roleInRanch: 'Delivers faster turnover, eggs, meat, and natural pest control.',
  },
  {
    id: 'pigs',
    group: 'Animals & Poultry',
    name: 'Pigs',
    summary: 'Structured pig rearing integrated into the ranch feed and waste loop.',
    roleInRanch: 'Uses processed/compatible farm inputs and contributes organic waste for biodigesters.',
  },
  {
    id: 'goats-sheep-rabbits',
    group: 'Animals & Poultry',
    name: 'Goats, Sheep & Rabbits',
    summary: 'Goats (and carefully managed sheep where compatible) plus rabbits.',
    roleInRanch: 'Adds diversified small-stock production and organic droppings to the circular loop.',
  },

  // Circular & Utilities
  {
    id: 'circular-waste-feed',
    group: 'Circular & Utilities',
    name: 'Circular Economy & Chicken Waste Processing',
    summary: 'No garbage in, no garbage out—including machines to process chicken waste so pigs can feed from there.',
    roleInRanch: 'Turns farm by-products and waste into usable feed inputs, energy, and fertility.',
  },
  {
    id: 'borehole-water',
    group: 'Circular & Utilities',
    name: 'Well / Borehole & Water Pump',
    summary: 'Sinking a borehole or digging a well with a pump for reliable water.',
    roleInRanch: 'Secures water for livestock, feed/crop plots, and ranch operations.',
  },
  {
    id: 'solar-biodigester',
    group: 'Circular & Utilities',
    name: 'Solar Panels & Biodigesters',
    summary: 'Solar panels for pumping and electricity, plus biodigesters for animal waste.',
    roleInRanch: 'Provides power for lighting and warming/brooding animals while recycling waste cleanly.',
  },
];

export const INVESTOR_PHASES = [
  {
    step: '01 • Now',
    title: 'Land & Bananas in Place (No Animals or Funding Yet)',
    detail: 'Starting from family land in Kagera with bananas already planted and no animals or outside funding yet.',
  },
  {
    step: '02 • This Year',
    title: 'Plant Several Avocado Trees',
    detail: 'Begin small by planting several avocado trees this year alongside existing bananas and feed crops.',
  },
  {
    step: '03 • Herd & Flock Build-Up',
    title: 'Bring in Chickens, Cows & Pigs',
    detail: 'Introduce poultry (chickens, guinea fowls, ducks), Ankole/mixed/dairy cows, pigs, goats/sheep, and rabbits.',
  },
  {
    step: '04 • Circular Tech & Borehole',
    title: 'Process Chicken Waste for Pigs, Circular Loop & Sink Borehole',
    detail: 'Add machines to process chicken waste for pig feed, run biodigesters & solar power, and sink a borehole.',
  },
];

export const PLEDGE_AMOUNTS = ['$1,000', '$5,000', '$15,000', '$25,000+'];