const express = require('express')
const cors = require('cors')
const dotenv = require('dotenv')

dotenv.config()

const app = express()
app.use(cors())
app.use(express.json())

const authRoutes = require('./routes/auth')
const roomRoutes = require('./routes/rooms')
const bookingRoutes = require('./routes/bookings')
const adminRoutes = require('./routes/admin')
const notificationsRouter = require('./routes/notifications')

app.use('/api/notifications', notificationsRouter)
app.use('/api/auth', authRoutes)
app.use('/api/rooms', roomRoutes)
app.use('/api/bookings', bookingRoutes)
app.use('/api/admin', adminRoutes)

app.get('/', (req, res) => {
  res.json({ message: 'Backend is running! ✅' })
})

const PORT = 5000
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`)
})