import type { Booking } from '../types/Booking'

/** Displays compact course labels while retaining full names for accessibility. */
export default function BookingCourseBadges({ booking, className = '' }: { booking: Booking, className?: string }) {
    if (booking.courses.length === 0 && !booking.subject) return null

    return (
        <div className={`d-flex flex-wrap gap-1 ${className}`}>
            {booking.courses.length > 0 ? (
                booking.courses.map(course => (
                    <span
                        key={course.courseCode}
                        className="badge text-bg-light text-wrap text-break text-start"
                        title={course.name}
                    >
                        {course.courseCode}
                        <span className="visually-hidden"> – {course.name}</span>
                    </span>
                ))
            ) : (
                // Older bookings may still have a free-text subject.
                <span className="badge text-bg-light text-wrap text-break text-start">{booking.subject}</span>
            )}
        </div>
    )
}
