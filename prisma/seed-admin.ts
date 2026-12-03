// prisma/seed-admin.ts
import 'dotenv/config';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const adminEmail = 'the_subsaharan@proton.me';

  const existing = await prisma.user.findFirst({
    where: {
      email: {
        equals: adminEmail,
        mode: 'insensitive',
      },
    },
  });

  const adminUser = existing
    ? await prisma.user.update({
        where: { id: existing.id },
        data: {
          email: adminEmail,
          name: 'RG000 Admin',
          username: 'RG000',
          role: 'ADMIN',
          profileComplete: true,
        },
      })
    : await prisma.user.create({
        data: {
          email: adminEmail,
          name: 'RG000 Admin',
          username: 'RG000',
          role: 'ADMIN',
          profileComplete: true,
        },
      });

  console.log('RG000 Admin ready:', {
    id: adminUser.id,
    clientNumber: adminUser.clientNumber,
    username: adminUser.username,
    email: adminUser.email,
    role: adminUser.role,
    profileComplete: adminUser.profileComplete,
  });
}

main()
  .catch((err) => {
    console.error('Failed to seed RG000 admin:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });