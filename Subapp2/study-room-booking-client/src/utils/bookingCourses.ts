import type { Booking } from '../types/Booking'
import type { Course } from '../types/Course'

export const MAX_BOOKING_COURSES = 3

/** Checks that the selection contains one to three different catalogue courses. */
export function hasValidCourseSelection(codes: string[], courses: Course[]): boolean {
    return codes.length >= 1 && codes.length <= MAX_BOOKING_COURSES
        && new Set(codes).size === codes.length
        && codes.every(code => courses.some(course => course.courseCode === code))
}

/** Displays all selected courses, falling back to the subject of older bookings. */
export function formatBookingCourses(booking: Booking): string {
    if (booking.courses.length === 0) return booking.subject
    return booking.courses.map(course => `${course.courseCode} – ${course.name}`).join(' · ')
}
