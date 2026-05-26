const express = require('express')
const { PrismaClient } = require('@prisma/client')
const jwt = require('jsonwebtoken')

const router = express.Router()
const prisma = new PrismaClient()

// Middleware - check if logged in
const authMiddleware = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1]
  if (!token) return res.status(401).json({ message: 'Not authorized' })
  try {
    const decoded = jwt.verify(token, 'secretkey123')
    req.userId = decoded.userId
    next()
  } catch {
    res.status(401).json({ message: 'Invalid token' })
  }
}

// GET all rooms
router.get('/', async (req, res) => {
  try {
    const rooms = await prisma.room.findMany()
    res.json(rooms)
  } catch (error) {
    res.status(500).json({ message: 'Something went wrong' })
  }
})

// GET single room
router.get('/:id', async (req, res) => {
  try {
    const room = await prisma.room.findUnique({
      where: { id: parseInt(req.params.id) }
    })
    res.json(room)
  } catch (error) {
    res.status(500).json({ message: 'Something went wrong' })
  }
})

module.exports = router