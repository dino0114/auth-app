const { PrismaClient } = require('@prisma/client')
const bcrypt = require('bcryptjs')
const prisma = new PrismaClient()

async function main() {
  const existing = await prisma.user.findUnique({ where: { email: 'superadmin@admin.com' } })
  if (!existing) {
    const hashed = await bcrypt.hash('SuperAdmin123!', 10)
    await prisma.user.create({
      data: {
        email: 'superadmin@admin.com',
        password: hashed,
        name: 'Super Admin',
        team: 'Management',
        role: 'superadmin'
      }
    })
    console.log('✅ Super Admin created!')
  } else {
    console.log('⚠️ Super Admin already exists!')
  }
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect())