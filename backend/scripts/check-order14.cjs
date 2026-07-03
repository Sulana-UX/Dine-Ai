const { PrismaClient } = require('../dist/generated/client.js');
const prisma = new PrismaClient();

async function main() {
  const items = await prisma.orderItem.findMany({
    where: { orderId: 14 },
    select: {
      id: true,
      status: true,
      assignedChefId: true,
      MenuItem: { select: { name: true, category: true } },
    },
  });
  console.log('Order 14 items:');
  console.log(JSON.stringify(items, null, 2));

  const allPending = await prisma.orderItem.findMany({
    where: { assignedChefId: null, status: 'PENDING' },
    select: {
      id: true,
      orderId: true,
      status: true,
      MenuItem: { select: { name: true, category: true } },
    },
  });
  console.log('\nAll unassigned PENDING items:');
  console.log(JSON.stringify(allPending, null, 2));

  const coldChefs = await prisma.user.findMany({
    where: { role: 'CHEF', kitchenSection: 'COLD' },
    select: { id: true, name: true, isOnline: true, kitchenSection: true },
  });
  console.log('\nCOLD chefs:');
  console.log(JSON.stringify(coldChefs, null, 2));
}

main().catch(console.error).finally(() => prisma.$disconnect());
