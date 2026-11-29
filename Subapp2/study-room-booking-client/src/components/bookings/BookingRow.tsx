import type { Booking } from '../../types/Booking'
import BookingCourseBadges from '../BookingCourseBadges'
import { formatTime, formatWeekday } from '../../utils/dateFormatting'
import DateBlock from '../DateBlock'

interface BookingRowProps {
    booking: Booking
    busy: boolean
    isPast: boolean
    onEdit: () => void
    onDelete: () => void
}

/** Displays one booking and its permitted management actions. */
export default function BookingRow({
    booking,
    busy,
    isPast,
    onEdit,
    onDelete,
}: BookingRowProps) {
    const classes = [
        'booking-row',
        isPast ? 'is-past' : '',
    ].join(' ')

    return (
        <li className={classes}>
            <DateBlock iso={booking.startTime} />

            <div className="booking-row-body">
                <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
                    <h3 className="booking-row-title text-break">{booking.topic}</h3>
                    <span className="booking-chip">
                        {booking.roomNumber} · {booking.building}
                    </span>
                    {booking.isPrivate && (
                        <span className="badge rounded-pill text-bg-secondary">Private</span>
                    )}
                </div>

                <BookingCourseBadges booking={booking} className="mb-2" />

                <p className="booking-row-meta">
                    <span className="text-capitalize">
                        {formatWeekday(booking.startTime)}
                    </span>
                    , {formatTime(booking.startTime)}–
                    {formatTime(booking.endTime)}
                    <span className="booking-row-dot">·</span>
                    {booking.organizerName}
                </p>
            </div>

            {booking.canManage && (
                <div className="booking-row-actions">
                    {!isPast && (
                        <button
                            type="button"
                            className="btn btn-sm btn-light"
                            disabled={busy}
                            onClick={onEdit}
                        >
                            Edit
                        </button>
                    )}
                    <button
                        type="button"
                        className="btn btn-sm btn-link text-danger text-decoration-none"
                        disabled={busy}
                        onClick={onDelete}
                    >
                        Delete
                    </button>
                </div>
            )}
        </li>
    )
}
