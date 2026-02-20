import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const password = await bcrypt.hash('password123', 12);

  const alice = await prisma.user.upsert({
    where: { email: 'alice@example.com' },
    update: {},
    create: {
      email: 'alice@example.com',
      name: 'Alice Johnson',
      password,
      color: '#ef4444',
    },
  });

  const bob = await prisma.user.upsert({
    where: { email: 'bob@example.com' },
    update: {},
    create: {
      email: 'bob@example.com',
      name: 'Bob Smith',
      password,
      color: '#3b82f6',
    },
  });

  const doc = await prisma.document.create({
    data: {
      title: 'Welcome Document',
      ownerId: alice.id,
      shares: {
        create: {
          userId: bob.id,
          role: 'EDITOR',
        },
      },
    },
  });

  console.log('Seeded:', { alice, bob, doc });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
