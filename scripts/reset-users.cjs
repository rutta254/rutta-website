const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

// The admin account to KEEP (exact spelling as stored now)
const KEEP_EMAIL = 'the_subSaharan@proton.me';

async function main() {
  const confirm = process.argv.includes('--confirm');

  const users = await prisma.user.findMany({
    select: {
      id: true,
      email: true,
      role: true,
      username: true,
      clientNumber: true,
    },
    orderBy: { createdAt: 'asc' },
  });

  const keep = users.filter((u) => u.email === KEEP_EMAIL);
  const remove = users.filter((u) => u.email !== KEEP_EMAIL);

  console.log('\nWILL KEEP AND UPDATE (' + keep.length + '):');
  keep.forEach((u) =>
    console.log('  -', u.email, '| role:', u.role, '| client no:', u.clientNumber)
  );

  console.log('\nWILL DELETE (' + remove.length + '):');
  remove.forEach((u) =>
    console.log('  -', u.email, '| role:', u.role, '| client no:', u.clientNumber)
  );

  if (keep.length !== 1) {
    console.log(
      '\nExpected exactly one account with email ' + KEEP_EMAIL + ' but found ' + keep.length + '. Nothing changed.'
    );
    return;
  }

  if (!confirm) {
    console.log('\nPreview only. Nothing was changed.');
    console.log('To apply, run: node scripts/reset-users.cjs --confirm');
    return;
  }

  const admin = keep[0];

  // 1. Delete everyone else (accounts and sessions go with them)
  const deleted = await prisma.user.deleteMany({
    where: { id: { in: remove.map((u) => u.id) } },
  });

  // 2. Clear all pending sign-in tokens
  const tokens = await prisma.verificationToken.deleteMany({});

  // 3. Update the admin: lowercase email, RG000, client number 1
  await prisma.user.update({
    where: { id: admin.id },
    data: {
      email: KEEP_EMAIL.toLowerCase(),
      role: 'ADMIN',
      username: 'RG000',
      clientNumber: 1,
      profileComplete: true,
    },
  });

  // 4. Next new user gets client number 2
  await prisma.$queryRaw`SELECT setval(pg_get_serial_sequence('"User"', 'clientNumber'), 1, true)`;

  console.log(
    '\nDone. Deleted ' + deleted.count + ' users and ' + tokens.count + ' tokens.'
  );
  console.log('Admin is now ' + KEEP_EMAIL.toLowerCase() + ' | RG000 | client number 1.');
  console.log('The next new user will be client number 2.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());