import { Link, useLocation } from 'react-router-dom'
import type { Booking } from '../types/Booking'
import BookingCourseBadges from './BookingCourseBadges'
import { formatDay, formatTime } from '../utils/dateFormatting'
import { authPath } from '../utils/returnPath'

interface SessionCardProps {
    session: Booking
    isAuthenticated: boolean
    busy: boolean
    onJoin: () => void
    onLeave: () => void
}

/** Displays a study session and its participation controls. */
export default function SessionCard({ session, isAuthenticated, busy, onJoin, onLeave }: SessionCardProps) {
    const location = useLocation()
    const returnPath = location.pathname + location.search
    const isFull = session.attendeeCount >= session.capacity

    return (
        <article className="card h-100">
            <div className="card-body p-4 d-flex flex-column">
                <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                    <h2 className="h5 fw-bold mb-0 text-break">{session.topic}</h2>

                    <span
                        className={`badge rounded-pill session-seats ${isFull ? 'is-full' : ''}`}
                    >
                        {session.attendeeCount} av {session.capacity} plasser
                    </span>
                </div>

                {!session.isPublic && (
                    <span className="badge rounded-pill text-bg-secondary align-self-start mb-2">
                        Privat
                    </span>
                )}

                <BookingCourseBadges booking={session} className="mb-3" />

                <ul className="session-facts">
                    <li>
                        <span className="text-capitalize">
                            {formatDay(session.startTime)}
                        </span>
                        , {formatTime(session.startTime)}–
                        {formatTime(session.endTime)}
                    </li>
                    <li>
                        {session.roomNumber} · {session.building}
                    </li>
                    <li>Arrangør: {session.organizerName}</li>
                </ul>

                <div className="mt-auto pt-3">
                    {session.isOrganizer ? (
                        <Link
                            to="/bookings"
                            className="btn btn-light btn-sm w-100"
                        >
                            Din økt – administrer
                        </Link>
                    ) : session.isParticipant ? (
                        <button
                            type="button"
                            className="btn btn-outline-secondary btn-sm w-100"
                            disabled={busy}
                            onClick={onLeave}
                        >
                            {busy ? 'Vent…' : 'Du er med – forlat økten'}
                        </button>
                    ) : !session.isPublic ? (
                        <button type="button" className="btn btn-light btn-sm w-100" disabled>
                            Privat økt
                        </button>
                    ) : isFull ? (
                        <button
                            type="button"
                            className="btn btn-light btn-sm w-100"
                            disabled
                        >
                            Fullt
                        </button>
                    ) : !isAuthenticated ? (
                        <Link to={authPath('/login', returnPath)} className="btn btn-primary btn-sm w-100">
                            Log in to join
                        </Link>
                    ) : (
                        <button
                            type="button"
                            className="btn btn-primary btn-sm w-100"
                            disabled={busy}
                            onClick={onJoin}
                        >
                            {busy ? 'Vent…' : 'Bli med'}
                        </button>
                    )}
                </div>
            </div>
        </article>
    )
}
