const express = require('express')
const { PrismaClient } = require('@prisma/client')
const jwt = require('jsonwebtoken')
const bcrypt = require('bcryptjs')

const router = express.Router()
const prisma = new PrismaClient()

const adminMiddleware = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1]
  if (!token) return res.status(401).json({ message: 'Not authorized' })
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secretkey123')
    if (decoded.role !== 'admin' && decoded.role !== 'superadmin') {
      return res.status(403).json({ message: 'Admin access required' })
    }
    req.userId = decoded.userId
    req.role = decoded.role
    next()
  } catch {
    res.status(401).json({ message: 'Invalid token' })
  }
}

const logActivity = async (userId, action, details) => {
  try {
    await prisma.activityLog.create({
      data: { userId, action, details }
    })
  } catch (e) {
    console.error('Log error:', e)
  }
}

const sendNotification = async (userId, message, type = 'info') => {
  try {
    await prisma.notification.create({
      data: { userId, message, type }
    })
  } catch (e) {
    console.error('Notification error:', e)
  }
}

// GET dashboard stats
router.get('/stats', adminMiddleware, async (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0]
    const [totalRooms, totalUsers, totalBookings, todayBookings, pendingBookings, availableRooms] = await Promise.all([
      prisma.room.count(),
      prisma.user.count({ where: { role: 'user' } }),
      prisma.booking.count(),
      prisma.booking.count({ where: { date: today } }),
      prisma.booking.count({ where: { status: 'pending' } }),
      prisma.room.count({ where: { status: 'available' } }),
    ])
    res.json({ totalRooms, totalUsers, totalBookings, todayBookings, pendingBookings, availableRooms })
  } catch (error) {
    res.status(500).json({ message: 'Something went wrong' })
  }
})

// GET all users
router.get('/users', adminMiddleware, async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      where: { role: 'user' },
      select: {
        id: true, email: true, name: true, team: true,
        role: true, createdAt: true,
        _count: { select: { bookings: true } }
      },
      orderBy: { createdAt: 'desc' }
    })
    res.json(users)
  } catch (error) {
    res.status(500).json({ message: 'Something went wrong' })
  }
})

// GET all rooms
router.get('/rooms', adminMiddleware, async (req, res) => {
  try {
    const rooms = await prisma.room.findMany({ orderBy: { createdAt: 'desc' } })
    res.json(rooms)
  } catch (error) {
    res.status(500).json({ message: 'Something went wrong' })
  }
})

// POST add room
router.post('/rooms', adminMiddleware, async (req, res) => {
  const { name, floor, capacity, amenities, color, requiresApproval } = req.body
  try {
    const room = await prisma.room.create({
      data: {
        name, floor,
        capacity: parseInt(capacity),
        amenities: amenities || [],
        color: color || 'blue',
        status: 'available',
        requiresApproval: requiresApproval || false
      }
    })
    res.json({ message: 'Room added! ✅', room })
  } catch (error) {
    res.status(500).json({ message: 'Something went wrong' })
  }
})

// PATCH edit room
router.patch('/rooms/:id', adminMiddleware, async (req, res) => {
  const { name, floor, capacity, amenities, color, status, requiresApproval } = req.body
  try {
    const room = await prisma.room.update({
      where: { id: parseInt(req.params.id) },
      data: { name, floor, capacity: parseInt(capacity), amenities, color, status, requiresApproval }
    })
    res.json({ message: 'Room updated! ✅', room })
  } catch (error) {
    res.status(500).json({ message: 'Something went wrong' })
  }
})

// DELETE room
router.delete('/rooms/:id', adminMiddleware, async (req, res) => {
  try {
    await prisma.booking.deleteMany({ where: { roomId: parseInt(req.params.id) } })
    await prisma.room.delete({ where: { id: parseInt(req.params.id) } })
    res.json({ message: 'Room deleted! ✅' })
  } catch (error) {
    res.status(500).json({ message: 'Something went wrong' })
  }
})

// GET all bookings (with pagination)
router.get('/bookings', adminMiddleware, async (req, res) => {
  const page = parseInt(req.query.page) || 1
  const limit = parseInt(req.query.limit) || 20
  const skip = (page - 1) * limit
  try {
    const [bookings, total] = await Promise.all([
      prisma.booking.findMany({
        include: { room: true, user: true },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit
      }),
      prisma.booking.count()
    ])
    res.json({ bookings, total, page, totalPages: Math.ceil(total / limit) })
  } catch (error) {
    res.status(500).json({ message: 'Something went wrong' })
  }
})

// PATCH approve booking
router.patch('/bookings/:id/approve', adminMiddleware, async (req, res) => {
  try {
    const booking = await prisma.booking.update({
      where: { id: parseInt(req.params.id) },
      data: { status: 'upcoming' },
      include: { room: true, user: true }
    })
    await logActivity(req.userId, 'APPROVE_BOOKING', `Approved booking #${booking.reference} for ${booking.room.name}`)
    await sendNotification(
      booking.userId,
      `✅ Your booking for ${booking.room.name} on ${booking.date} has been approved!`,
      'success'
    )
    res.json({ message: 'Booking approved! ✅', booking })
  } catch (error) {
    res.status(500).json({ message: 'Something went wrong' })
  }
})

// PATCH reject booking
router.patch('/bookings/:id/reject', adminMiddleware, async (req, res) => {
  try {
    const booking = await prisma.booking.update({
      where: { id: parseInt(req.params.id) },
      data: { status: 'cancelled' },
      include: { room: true, user: true }
    })
    await logActivity(req.userId, 'REJECT_BOOKING', `Rejected booking #${booking.reference} for ${booking.room.name}`)
    await sendNotification(
      booking.userId,
      `❌ Your booking for ${booking.room.name} on ${booking.date} has been rejected.`,
      'error'
    )
    res.json({ message: 'Booking rejected!', booking })
  } catch (error) {
    res.status(500).json({ message: 'Something went wrong' })
  }
})

// PATCH edit booking
router.patch('/bookings/:id/edit', adminMiddleware, async (req, res) => {
  const { date, startTime, endTime, purpose, attendees } = req.body
  try {
    const booking = await prisma.booking.update({
      where: { id: parseInt(req.params.id) },
      data: { date, startTime, endTime, purpose, attendees: parseInt(attendees) },
      include: { room: true }
    })
    await logActivity(req.userId, 'EDIT_BOOKING', `Edited booking for ${booking.room.name} on ${date}`)
    await sendNotification(
      booking.userId,
      `✏️ Your booking for ${booking.room.name} on ${booking.date} has been updated by admin.`,
      'info'
    )
    res.json(booking)
  } catch (err) {
    res.status(500).json({ message: 'Failed to update booking.' })
  }
})

// PATCH cancel booking
router.patch('/bookings/:id/cancel', adminMiddleware, async (req, res) => {
  try {
    const booking = await prisma.booking.update({
      where: { id: parseInt(req.params.id) },
      data: { status: 'cancelled' },
      include: { room: true }
    })
    await logActivity(req.userId, 'CANCEL_BOOKING', `Cancelled booking for ${booking.room.name}`)
    await sendNotification(
      booking.userId,
      `🚫 Your booking for ${booking.room.name} on ${booking.date} has been cancelled by admin.`,
      'info'
    )
    res.json({ message: 'Booking cancelled!', booking })
  } catch (error) {
    res.status(500).json({ message: 'Something went wrong' })
  }
})

// GET activity logs
router.get('/logs', adminMiddleware, async (req, res) => {
  try {
    const logs = await prisma.activityLog.findMany({
      include: { user: { select: { name: true, email: true } } },
      orderBy: { createdAt: 'desc' },
      take: 100
    })
    res.json(logs)
  } catch (error) {
    res.status(500).json({ message: 'Something went wrong' })
  }
})

// GET global search
router.get('/search', adminMiddleware, async (req, res) => {
  const { q } = req.query
  if (!q || q.trim().length < 2) {
    return res.json({ rooms: [], bookings: [], users: [] })
  }
  const query = q.toLowerCase().trim()
  try {
    const [rooms, bookings, users] = await Promise.all([
      prisma.room.findMany({
        where: {
          OR: [
            { name: { contains: query, mode: 'insensitive' } },
            { floor: { contains: query, mode: 'insensitive' } },
          ]
        },
        take: 5
      }),
      prisma.booking.findMany({
        where: {
          OR: [
            { reference: { contains: query, mode: 'insensitive' } },
            { purpose: { contains: query, mode: 'insensitive' } },
            { user: { name: { contains: query, mode: 'insensitive' } } },
            { room: { name: { contains: query, mode: 'insensitive' } } },
          ]
        },
        include: { room: true, user: true },
        take: 5
      }),
      prisma.user.findMany({
        where: {
          OR: [
            { name: { contains: query, mode: 'insensitive' } },
            { email: { contains: query, mode: 'insensitive' } },
            { team: { contains: query, mode: 'insensitive' } },
          ]
        },
        select: { id: true, name: true, email: true, team: true, role: true },
        take: 5
      })
    ])
    res.json({ rooms, bookings, users })
  } catch (error) {
    res.status(500).json({ message: 'Something went wrong' })
  }
})
// Superadmin-only middleware
const superAdminMiddleware = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1]
  if (!token) return res.status(401).json({ message: 'Not authorized' })
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secretkey123')
    if (decoded.role !== 'superadmin') {
      return res.status(403).json({ message: 'Super Admin access required' })
    }
    req.userId = decoded.userId
    req.role = decoded.role
    next()
  } catch {
    res.status(401).json({ message: 'Invalid token' })
  }
}

// 👑 GET all admins
router.get('/admins', superAdminMiddleware, async (req, res) => {
  try {
    const admins = await prisma.user.findMany({
      where: { role: 'admin' },
      select: {
        id: true, email: true, name: true, team: true,
        role: true, createdAt: true,
        _count: { select: { bookings: true } }
      },
      orderBy: { createdAt: 'desc' }
    })
    res.json(admins)
  } catch (error) {
    res.status(500).json({ message: 'Something went wrong' })
  }
})

// 👑 POST create admin
router.post('/admins', superAdminMiddleware, async (req, res) => {
  const { email, name, team, password } = req.body
  try {
    const existing = await prisma.user.findUnique({ where: { email } })
    if (existing) return res.status(400).json({ message: 'Email already exists.' })

    const hashed = await bcrypt.hash(password, 10)
    const admin = await prisma.user.create({
      data: { email, name, team, password: hashed, role: 'admin' }
    })
    await logActivity(req.userId, 'CREATE_ADMIN', `Created admin account for ${email}`)
    res.json({ message: 'Admin created! ✅', admin })
  } catch (error) {
    res.status(500).json({ message: 'Something went wrong' })
  }
})

// 👑 DELETE admin
router.delete('/admins/:id', superAdminMiddleware, async (req, res) => {
  try {
    await prisma.user.delete({ where: { id: parseInt(req.params.id) } })
    await logActivity(req.userId, 'DELETE_ADMIN', `Deleted admin #${req.params.id}`)
    res.json({ message: 'Admin deleted! ✅' })
  } catch (error) {
    res.status(500).json({ message: 'Something went wrong' })
  }
})

// 👑 PATCH promote user to admin
router.patch('/admins/:id/promote', superAdminMiddleware, async (req, res) => {
  try {
    const user = await prisma.user.update({
      where: { id: parseInt(req.params.id) },
      data: { role: 'admin' }
    })
    await logActivity(req.userId, 'PROMOTE_USER', `Promoted ${user.email} to admin`)
    res.json({ message: `${user.name} is now an Admin! ✅`, user })
  } catch (error) {
    res.status(500).json({ message: 'Something went wrong' })
  }
})

// 👑 PATCH demote admin to user
router.patch('/admins/:id/demote', superAdminMiddleware, async (req, res) => {
  try {
    const user = await prisma.user.update({
      where: { id: parseInt(req.params.id) },
      data: { role: 'user' }
    })
    await logActivity(req.userId, 'DEMOTE_ADMIN', `Demoted ${user.email} to user`)
    res.json({ message: `${user.name} demoted to User.`, user })
  } catch (error) {
    res.status(500).json({ message: 'Something went wrong' })
  }
})
module.exports = router