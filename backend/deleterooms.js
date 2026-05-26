const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function main() {
  await prisma.booking.deleteMany()
  await prisma.room.deleteMany()
  console.log('✅ All rooms and bookings deleted!')
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect())