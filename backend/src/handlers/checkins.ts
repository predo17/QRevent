import { prisma } from '../lib/prisma.js'
import type { JWTPayload } from '../types/index.js'

export async function checkIn(c: any) {
  try {
    const user = c.get('user') as JWTPayload
    const eventId = c.req.param('eventId')

    const body = await c.req.json()
    const { qrToken } = body

    if (!qrToken) {
      return c.json({ error: 'QR token is required' }, 400)
    }

    // Verify if QR token matches the event
    const event = await prisma.event.findUnique({
      where: { id: eventId }
    })

    if (!event) {
      return c.json({ error: 'Event not found' }, 404)
    }

    if (event.qrToken !== qrToken) {
      return c.json({ error: 'Invalid QR code' }, 401)
    }

    // Check if user already checked in
    const existingCheckIn = await prisma.checkIn.findUnique({
      where: {
        userId_eventId: {
          userId: user.userId,
          eventId
        }
      }
    })

    if (existingCheckIn) {
      return c.json({ error: 'User already checked in to this event' }, 400)
    }

    const checkIn = await prisma.checkIn.create({
      data: {
        userId: user.userId,
        eventId,
        checkedAt: new Date()
      }
    })

    return c.json({
      id: checkIn.id,
      userId: checkIn.userId,
      eventId: checkIn.eventId,
      checkedAt: checkIn.checkedAt
    }, 201)
  } catch (error) {
    console.error('Check-in error:', error)
    return c.json({ error: 'Internal server error' }, 500)
  }
}

export async function getEventCheckIns(c: any) {
  try {
    const user = c.get('user') as JWTPayload
    const eventId = c.req.param('eventId')

    // Verify if user is admin or the event organizer
    const event = await prisma.event.findUnique({
      where: { id: eventId }
    })

    if (!event) {
      return c.json({ error: 'Event not found' }, 404)
    }

    if (user.role !== 'ADMIN') {
      return c.json({ error: 'Only admins can view check-ins' }, 403)
    }

    const checkIns = await prisma.checkIn.findMany({
      where: { eventId },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            address: true,
            role: true
          }
        }
      }
    })

    return c.json({
      eventId,
      totalCheckIns: checkIns.length,
      checkIns: checkIns.map(checkIn => ({
        id: checkIn.id,
        user: checkIn.user,
        checkedAt: checkIn.checkedAt
      }))
    })
  } catch (error) {
    console.error('Get check-ins error:', error)
    return c.json({ error: 'Internal server error' }, 500)
  }
}
