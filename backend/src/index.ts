import 'dotenv/config'
import { serve } from '@hono/node-server'
import { Hono } from 'hono'
import { registerUser, login } from './handlers/auth.js'
import { createEvent, getEvent, listEvents } from './handlers/events.js'
import { checkIn, getEventCheckIns } from './handlers/checkins.js'
import { authMiddleware } from './middleware/auth.js'

const app = new Hono()

// Health check route
app.get('/', (c) => {
  return c.json({
    status: 'online',
    message: 'QRevent API is running!',
    version: '0.1.0',
    endpoints: {
      auth: ['/users (POST)', '/auth/login (POST)'],
      events: ['/events (POST, GET)', '/events/:eventId (GET)'],
      checkins: ['/events/:eventId/checkin (POST)', '/events/:eventId/checkins (GET)']
    }
  })
})

// Public routes
app.post('/users', registerUser)
app.post('/auth/login', login)

// Protected routes with middleware
app.post('/events', authMiddleware, createEvent)
app.get('/events', authMiddleware, listEvents)
app.get('/events/:eventId', authMiddleware, getEvent)
app.post('/events/:eventId/checkin', authMiddleware, checkIn)
app.get('/events/:eventId/checkins', authMiddleware, getEventCheckIns)

serve({
  fetch: app.fetch,
  port: process.env.PORT ? parseInt(process.env.PORT) : parseInt('PORT', 3000)
}, (info) => {
  console.log(`🚀 Server is running on http://localhost:${info.port}`)
})
