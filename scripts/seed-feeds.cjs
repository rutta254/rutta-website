const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

const SAMPLES = [
  { name: 'Sample Layers Mash', animalType: 'Poultry', bagSizeKg: 70, pricePerBag: 3200, proteinPct: 16, sortOrder: 1 },
  { name: 'Sample Broiler Finisher', animalType: 'Poultry', bagSizeKg: 70, pricePerBag: 3600, proteinPct: 19, sortOrder: 2 },
  { name: 'Sample Dairy Meal', animalType: 'Dairy', bagSizeKg: 70, pricePerBag: 2800, proteinPct: 16, sortOrder: 3 },
  { name: 'Sample Pig Grower', animalType: 'Pigs', bagSizeKg: 70, pricePerBag: 3000, proteinPct: 16, sortOrder: 4 },
];

async function main() {
  const existing = await prisma.feedProduct.count();
  if (existing > 0) {
    console.log('Feed products already exist (' + existing + '). Nothing added.');
    return;
  }

  for (const s of SAMPLES) {
    await prisma.feedProduct.create({
      data: {
        ...s,
        description: 'Placeholder product. Replace this with your real product details.',
        inStock: true,
      },
    });
  }
  console.log('Added ' + SAMPLES.length + ' sample feed products.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());