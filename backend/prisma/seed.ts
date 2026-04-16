import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Create demo user
  const hashedPassword = await bcrypt.hash('demo123', 10);
  
  const demoUser = await prisma.user.upsert({
    where: { email: 'demo@financetracker.com' },
    update: {},
    create: {
      email: 'demo@financetracker.com',
      password: hashedPassword,
      name: 'Demo User',
    },
  });

  console.log('✅ Created demo user:', demoUser.email);

  // Create default account
  const defaultAccount = await prisma.account.upsert({
    where: {
      id: 'demo-account',
    },
    update: {},
    create: {
      id: 'demo-account',
      userId: demoUser.id,
      name: 'Main Account',
      type: 'manual',
      balance: 0,
    },
  });

  console.log('✅ Created default account:', defaultAccount.name);

  // Create sample transactions
  const sampleTransactions = [
    {
      description: 'Monthly Salary',
      amount: 4500,
      type: 'income',
      category: 'Salary',
      date: new Date('2026-03-01'),
    },
    {
      description: 'Rent Payment',
      amount: 1200,
      type: 'expense',
      category: 'Housing',
      date: new Date('2026-03-02'),
    },
    {
      description: 'Grocery Shopping',
      amount: 145,
      type: 'expense',
      category: 'Food',
      date: new Date('2026-03-05'),
    },
    {
      description: 'Freelance Project',
      amount: 800,
      type: 'income',
      category: 'Other',
      date: new Date('2026-03-08'),
    },
    {
      description: 'Internet Bill',
      amount: 70,
      type: 'expense',
      category: 'Housing',
      date: new Date('2026-03-09'),
    },
    {
      description: 'Bus Pass',
      amount: 80,
      type: 'expense',
      category: 'Transport',
      date: new Date('2026-03-12'),
    },
    {
      description: 'Pharmacy',
      amount: 35,
      type: 'expense',
      category: 'Health',
      date: new Date('2026-03-14'),
    },
  ];

  for (const tx of sampleTransactions) {
    await prisma.transaction.create({
      data: {
        ...tx,
        userId: demoUser.id,
        accountId: defaultAccount.id,
      },
    });
  }

  console.log(`✅ Created ${sampleTransactions.length} sample transactions`);

  // Create sample budget
  await prisma.budget.upsert({
    where: {
      id: 'demo-budget',
    },
    update: {},
    create: {
      id: 'demo-budget',
      userId: demoUser.id,
      amount: 3000,
      period: 'monthly',
    },
  });

  console.log('✅ Created monthly budget: $3000');

  console.log('\n🎉 Database seeded successfully!');
  console.log('\n📝 Demo Credentials:');
  console.log('   Email: demo@financetracker.com');
  console.log('   Password: demo123');
  console.log('\n🚀 You can now login and test the API!');
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
