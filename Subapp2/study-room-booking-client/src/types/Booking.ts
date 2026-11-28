import type { Course } from './Course'

/** A booked study session, including permissions calculated by the server. */
export interface Booking {
    id: number
    courses: Pick<Course, 'courseCode' | 'name'>[]
    subject: string
    topic: string

    // Room details for display; only the ID is sent when saving.
    roomId: number
    roomNumber: string
    building: string
    capacity: number
    startTime: string
    endTime: string

    // Private sessions are hidden from Open sessions and cannot be joined.
    isPrivate: boolean

    organizerName: string
    // The organizer (if present) plus registered participants.
    attendeeCount: number
    isOrganizer: boolean
    isParticipant: boolean
    canManage: boolean
}

/** Create/update payload. Ownership and permissions are determined by the API. */
export interface BookingRequest {
    courseCodes: string[]
    topic: string
    roomId: number
    startTime: string
    endTime: string
    isPrivate: boolean
}
