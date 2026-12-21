const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();
const ADMIN_EMAIL = 'the_subsaharan@proton.me';

function isAdmin(u) {
  return (
    (u.email && u.email.trim().toLowerCase() === ADMIN_EMAIL) ||
    u.role === 'ADMIN' ||
    u.username === 'RG000'
  );
}

async function main() {
  const confirm = process.argv.includes('--confirm');

  const users = await prisma.user.findMany({
    select: {
      id: true,
      email: true,
      role: true,
      username: true,
      clientNumber: true,
      createdAt: true,
    },
    orderBy: { createdAt: 'asc' },
  });

  const keep = users.filter(isAdmin);
  const remove = users.filter((u) => !isAdmin(u));

  console.log('\nWILL KEEP (' + keep.length + '):');
  keep.forEach((u) =>
    console.log('  -', u.email, '| role:', u.role, '| client no:', u.clientNumber)
  );

  console.log('\nWILL DELETE (' + remove.length + '):');
  remove.forEach((u) =>
    console.log('  -', u.email, '| role:', u.role, '| client no:', u.clientNumber)
  );

  if (keep.length === 0) {
    console.log('\nNo admin account found. Nothing deleted.');
    return;
  }

  if (!confirm) {
    console.log('\nPreview only. Nothing was deleted.');
    console.log('To delete, run: node scripts/cleanup-users.cjs --confirm');
    return;
  }

  const deleted = await prisma.user.deleteMany({
    where: { id: { in: remove.map((u) => u.id) } },
  });
  const tokens = await prisma.verificationToken.deleteMany({
    where: { identifier: { not: ADMIN_EMAIL } },
  });

  console.log(
    '\nDone. Deleted ' + deleted.count + ' users and ' + tokens.count + ' pending sign-in tokens.'
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());