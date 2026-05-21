import { prisma } from '../lib/prisma.js'
import type { JWTPayload } from '../types/index.js'
import { v4 as uuidv4 } from 'uuid'

export async function createEvent(c: any) {
  try {
    const user = c.get('user') as JWTPayload

    if (user.role !== 'ADMIN') {
      return c.json({ error: 'Only admins can create events' }, 403)
    }

    const body = await c.req.json()
    const { title, description, date, location } = body

    if (!title || !date) {
      return c.json({ error: 'Missing required fields' }, 400)
    }

    const qrToken = uuidv4()

    const event = await prisma.event.create({
      data: {
        title,
        description: description || null,
        date: new Date(date),
        location: location || null,
        qrToken
      }
    })

    return c.json({
      id: event.id,
      title: event.title,
      description: event.description,
      date: event.date,
      location: event.location,
      qrToken: event.qrToken,
      createdAt: event.createdAt
    }, 201)
  } catch (error) {
    console.error('Create event error:', error)
    return c.json({ error: 'Internal server error' }, 500)
  }
}

export async function getEvent(c: any) {
  try {
    const eventId = c.req.param('eventId')

    const event = await prisma.event.findUnique({
      where: { id: eventId }
    })

    if (!event) {
      return c.json({ error: 'Event not found' }, 404)
    }

    return c.json({
      id: event.id,
      title: event.title,
      description: event.description,
      date: event.date,
      location: event.location,
      qrToken: event.qrToken,
      createdAt: event.createdAt
    })
  } catch (error) {
    console.error('Get event error:', error)
    return c.json({ error: 'Internal server error' }, 500)
  }
}

export async function listEvents(c: any) {
  try {
    const events = await prisma.event.findMany()

    return c.json({
      events: events.map(event => ({
        id: event.id,
        title: event.title,
        description: event.description,
        date: event.date,
        location: event.location,
        qrToken: event.qrToken,
        createdAt: event.createdAt
      }))
    })
  } catch (error) {
    console.error('List events error:', error)
    return c.json({ error: 'Internal server error' }, 500)
  }
}
