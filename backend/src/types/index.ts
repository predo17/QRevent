export interface User {
    id: string
    name: string
    email: string
    password: string
    role: 'ADMIN' | 'USER'
    createdAt: Date
}

export interface Event {
    id: string
    title: string
    description?: string
    date: Date
    location?: string
    qrToken: string
    createdAt: Date
}

export interface CheckIn {
    id: string
    userId: string
    eventId: string
    checkedAt: Date
}

export interface JWTPayload {
    userId: string
    role: 'ADMIN' | 'USER'
    iat: number
    exp: number
}

export interface RegisterInput {
    name: string
    email: string
    password: string
}

export interface LoginInput {
    email: string
    password: string
}

export interface CreateEventInput {
    title: string
    description?: string
    date: string
    location?: string
}

export interface CheckInInput {
    qrToken: string
}
