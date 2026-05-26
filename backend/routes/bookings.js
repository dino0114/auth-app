const express = require('express')
const { PrismaClient } = require('@prisma/client')
const jwt = require('jsonwebtoken')

const router = express.Router()
const prisma = new PrismaClient()

const authMiddleware = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1]
  if (!token) return res.status(401).json({ message: 'Not authorized' })
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secretkey123')
    req.userId = decoded.userId
    next()
  } catch {
    res.status(401).json({ message: 'Invalid token' })
  }
}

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

const generateRef = (id) => {
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, '')
  return `RES-${date}-${String(id).padStart(4, '0')}`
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

// GET my bookings
router.get('/my', authMiddleware, async (req, res) => {
  try {
    const bookings = await prisma.booking.findMany({
      where: { userId: req.userId },
      include: { room: true },
      orderBy: { createdAt: 'desc' }
    })
    res.json(bookings)
  } catch (error) {
    res.status(500).json({ message: 'Something went wrong' })
  }
})

// GET today's schedule
router.get('/today', authMiddleware, async (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0]
    const bookings = await prisma.booking.findMany({
      where: { userId: req.userId, date: today },
      include: { room: true },
      orderBy: { startTime: 'asc' }
    })
    res.json(bookings)
  } catch (error) {
    res.status(500).json({ message: 'Something went wrong' })
  }
})

// GET all bookings (admin)
router.get('/all', adminMiddleware, async (req, res) => {
  try {
    const bookings = await prisma.booking.findMany({
      include: { room: true, user: true },
      orderBy: { createdAt: 'desc' }
    })
    res.json(bookings)
  } catch (error) {
    res.status(500).json({ message: 'Something went wrong' })
  }
})

// GET pending bookings (admin)
router.get('/pending', adminMiddleware, async (req, res) => {
  try {
    const bookings = await prisma.booking.findMany({
      where: { status: 'pending' },
      include: { room: true, user: true },
      orderBy: { createdAt: 'desc' }
    })
    res.json(bookings)
  } catch (error) {
    res.status(500).json({ message: 'Something went wrong' })
  }
})

// POST create booking
router.post('/', authMiddleware, async (req, res) => {
  const { roomId, date, startTime, endTime, purpose, attendees } = req.body

  try {
    const room = await prisma.room.findUnique({
      where: { id: parseInt(roomId) }
    })

    if (!room) return res.status(404).json({ message: 'Room not found' })

    const conflicts = await prisma.booking.findMany({
      where: {
        roomId: parseInt(roomId),
        date: date,
        status: { in: ['upcoming', 'confirmed', 'pending'] },
        AND: [
          { startTime: { lt: endTime } },
          { endTime: { gt: startTime } }
        ]
      }
    })

    if (conflicts.length > 0) {
      const c = conflicts[0]
      return res.status(409).json({
        message: `Room is already booked from ${c.startTime} – ${c.endTime} on this date.`
      })
    }

    const bookingStatus = room.requiresApproval ? 'pending' : 'upcoming'

    const booking = await prisma.booking.create({
      data: {
        userId: req.userId,
        roomId: parseInt(roomId),
        date,
        startTime,
        endTime,
        purpose,
        attendees: parseInt(attendees) || 1,
        status: bookingStatus,
        reference: 'TEMP'
      },
      include: { room: true }
    })

    const updated = await prisma.booking.update({
      where: { id: booking.id },
      data: { reference: generateRef(booking.id) },
      include: { room: true }
    })

    await sendNotification(
      req.userId,
      room.requiresApproval
        ? `⏳ Your booking for ${room.name} on ${date} is pending approval.`
        : `✅ Your booking for ${room.name} on ${date} is confirmed!`,
      room.requiresApproval ? 'info' : 'success'
    )

    res.json({
      message: room.requiresApproval
        ? 'Booking request submitted! Waiting for admin approval. ⏳'
        : 'Booking confirmed! ✅',
      booking: updated,
      requiresApproval: room.requiresApproval
    })
  } catch (error) {
    res.status(500).json({ message: 'Something went wrong', error })
  }
})

// PATCH approve booking (admin)
router.patch('/:id/approve', adminMiddleware, async (req, res) => {
  try {
    const booking = await prisma.booking.update({
      where: { id: parseInt(req.params.id) },
      data: { status: 'upcoming' },
      include: { room: true, user: true }
    })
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

// PATCH reject booking (admin)
router.patch('/:id/reject', adminMiddleware, async (req, res) => {
  try {
    const booking = await prisma.booking.update({
      where: { id: parseInt(req.params.id) },
      data: { status: 'cancelled' },
      include: { room: true, user: true }
    })
    await sendNotification(
      booking.userId,
      `❌ Your booking for ${booking.room.name} on ${booking.date} has been rejected.`,
      'error'
    )
    res.json({ message: 'Booking rejected.', booking })
  } catch (error) {
    res.status(500).json({ message: 'Something went wrong' })
  }
})

// PATCH cancel booking
router.patch('/:id/cancel', authMiddleware, async (req, res) => {
  try {
    const booking = await prisma.booking.update({
      where: { id: parseInt(req.params.id) },
      data: { status: 'cancelled' },
      include: { room: true }
    })
    await sendNotification(
      req.userId,
      `🚫 Your booking for ${booking.room.name} on ${booking.date} has been cancelled.`,
      'info'
    )
    res.json({ message: 'Booking cancelled!', booking })
  } catch (error) {
    res.status(500).json({ message: 'Something went wrong' })
  }
})

module.exports = router