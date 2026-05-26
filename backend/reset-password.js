const { PrismaClient } = require('@prisma/client')
const bcrypt = require('bcryptjs')
const prisma = new PrismaClient()

async function main() {
  // Reset admin
  const adminHash = await bcrypt.hash('Admin123', 10)
  await prisma.user.update({
    where: { email: 'test@example.com' },
    data: { password: adminHash }
  })
  console.log('Admin password reset to: Admin123')

  // Reset user
  const userHash = await bcrypt.hash('User1234', 10)
  await prisma.user.update({
    where: { email: 'test2@example.com' },
    data: { password: userHash }
  })
  console.log('User password reset to: User1234')
}

main().then(() => prisma.$disconnect())