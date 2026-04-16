import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🗑️  Clearing all demo data...');

  // Delete all data in correct order (respecting foreign keys)
  await prisma.transaction.deleteMany();
  console.log('✅ Cleared all transactions');

  await prisma.budget.deleteMany();
  console.log('✅ Cleared all budgets');

  await prisma.account.deleteMany();
  console.log('✅ Cleared all accounts');

  await prisma.user.deleteMany();
  console.log('✅ Cleared all users');

  console.log('\n🎉 Database cleared successfully!');
  console.log('📝 No demo users exist. Users must register to use the app.');
}

main()
  .catch((e) => {
    console.error('❌ Failed to clear database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
