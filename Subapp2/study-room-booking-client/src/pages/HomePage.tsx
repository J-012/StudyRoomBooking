import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import { getBookings } from '../api/bookingsApi'
import { useAuth } from '../context/useAuth'
import type { Booking } from '../types/Booking'
import BookingCourseBadges from '../components/BookingCourseBadges'

import { formatTime } from '../utils/dateFormatting'
import DateBlock from '../components/DateBlock'

import './HomePage.css'

const steps = [
    'Choose a time',
    'Find an available room',
    'Book and show up',
]

/** Shows the next three bookings for the signed-in student. */
function UpcomingSessions() {
    const [items, setItems] = useState<Booking[] | null>(null)
    const [failed, setFailed] = useState(false)

    useEffect(() => {
        let cancelled = false

        getBookings()
            .then((data) => {
                if (cancelled) return
                const now = Date.now()
                setItems(
                    data
                        .filter((b) => new Date(b.endTime).getTime() >= now)
                        .sort(
                            (a, b) =>
                                new Date(a.startTime).getTime() -
                                new Date(b.startTime).getTime()
                        )
                        .slice(0, 3)
                )
            })
            .catch(() => {
                if (!cancelled) setFailed(true)
            })

        return () => {
            cancelled = true
        }
    }, [])

    return (
        <div className="hp-panel">
            <div className="hp-panel-head">
                <span className="hp-panel-title">Your upcoming sessions</span>
                <Link to="/bookings" className="hp-panel-link">
                    View all
                </Link>
            </div>

            {failed ? (
                <p className="hp-panel-empty">
                    Could not load your bookings right now.
                </p>
            ) : items === null ? (
                <ul className="hp-sessions">
                    {[0, 1, 2].map((i) => (
                        <li key={i} className="hp-session hp-skeleton loading-skeleton" aria-hidden="true" />
                    ))}
                </ul>
            ) : items.length === 0 ? (
                <div className="hp-panel-empty">
                    <p className="mb-3">You have no upcoming sessions.</p>
                    <Link to="/room-overview" className="btn btn-primary btn-sm px-3">
                        Book a room
                    </Link>
                </div>
            ) : (
                <ul className="hp-sessions">
                    {items.map((booking) => (
                        <li key={booking.id} className="hp-session">
                            <DateBlock iso={booking.startTime} compact />
                            <div className="min-w-0">
                                <p className="hp-session-title">
                                    {booking.topic}
                                </p>
                                <BookingCourseBadges booking={booking} className="my-1" />
                                <p className="hp-session-meta">
                                    {formatTime(booking.startTime)}–
                                    {formatTime(booking.endTime)} ·{' '}
                                    {booking.roomNumber}, {booking.building}
                                </p>
                            </div>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    )
}

/** Illustrates the booking flow for guests without using live data. */
function BookingPreview() {
    const rooms = [
        { number: 'A2-14', building: 'Building A', selected: false },
        { number: 'B1-05', building: 'Building B', selected: true },
        { number: 'B3-22', building: 'Building B', selected: false },
    ]

    return (
        <div className="hp-panel" aria-hidden="true">
            <div className="hp-panel-head">
                <span className="hp-panel-title">New booking</span>
                <span className="hp-preview-tag">Example</span>
            </div>

            <div className="hp-preview-fields">
                <div className="hp-preview-field">
                    <span>Date</span>
                    <strong>Tuesday, 18 Nov.</strong>
                </div>
                <div className="hp-preview-field">
                    <span>Time</span>
                    <strong>14:00–16:00</strong>
                </div>
            </div>

            <span className="hp-preview-label">Available rooms (3)</span>

            <div className="hp-preview-rooms">
                {rooms.map((room) => (
                    <div
                        key={room.number}
                        className={`hp-preview-room ${room.selected ? 'is-selected' : ''}`}
                    >
                        <strong>{room.number}</strong>
                        <span>{room.building}</span>
                    </div>
                ))}
            </div>

            <div className="hp-preview-button">Book room</div>
        </div>
    )
}

/** Landing page with role-specific navigation and booking information. */
function HomePage() {
    const { isAuthenticated, isAdmin, fullName } = useAuth()
    const isStudent = isAuthenticated && !isAdmin

    return (
        <main>
            <section className="hp-hero">
                <div className="container">
                    <div className="row align-items-center g-5">
                        <div className="col-lg-6">
                            <span className="hp-eyebrow">
                                {isAuthenticated
                                    ? `Hello, ${fullName}`
                                    : 'Study rooms for students'}
                            </span>

                            <h1 className="hp-title">
                                Find an available study room
                            </h1>
                            <div className="d-flex flex-wrap gap-2">
                                {!isAuthenticated && (
                                    <>
                                        <Link
                                            to="/login"
                                            className="btn btn-primary btn-lg px-4"
                                        >
                                            Log in
                                        </Link>
                                        <Link
                                            to="/room-overview"
                                            className="btn btn-outline-dark btn-lg px-4"
                                        >
                                            View room overview
                                        </Link>
                                    </>
                                )}

                                {isStudent && (
                                    <>
                                        <Link
                                            to="/room-overview"
                                            className="btn btn-primary btn-lg px-4"
                                        >
                                            Find rooms
                                        </Link>

                                        <Link
                                            to="/bookings"
                                            className="btn btn-outline-dark btn-lg px-4"
                                        >
                                            My bookings
                                        </Link>
                                    </>
                                )}

                                {isAdmin && (
                                    <>
                                        <Link
                                            to="/admin"
                                            className="btn btn-primary btn-lg px-4"
                                        >
                                            Administration
                                        </Link>
                                        <Link
                                            to="/room-overview"
                                            className="btn btn-outline-dark btn-lg px-4"
                                        >
                                            View room overview
                                        </Link>
                                    </>
                                )}
                            </div>
                        </div>

                        <div className="col-lg-6">
                            <div className="hp-visual">
                                {isStudent ? (
                                    <UpcomingSessions />
                                ) : (
                                    <BookingPreview />
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            <section className="container pb-5">
                <div className="text-center mb-4">
                    <span className="section-eyebrow">How it works</span>
                    <h2 className="h3 fw-bold mt-1">Three steps to an available room</h2>
                </div>

                <ol className="hp-steps">
                    {steps.map((step, index) => (
                        <li key={step} className="hp-step">
                            <span className="hp-step-number">{index + 1}</span>
                            <h3 className="hp-step-title">{step}</h3>
                        </li>
                    ))}
                </ol>

                {isAuthenticated ? (
                    <div className="hp-band">
                        <div>
                            <h2 className="h4 fw-bold mb-1">
                                Looking for a specific room?
                            </h2>
                            <p className="text-secondary mb-0">
                                Search by building and number of seats to see what is
                                available right now.
                            </p>
                        </div>
                        <Link
                            to="/room-overview"
                            className="btn btn-dark px-4 text-nowrap"
                        >
                            Open room overview
                        </Link>
                    </div>
                ) : (
                    <div className="hp-band">
                        <div>
                            <h2 className="h4 fw-bold mb-1">
                                Ready for your next study session?
                            </h2>
                            <p className="text-secondary mb-0">
                                Create an account to book rooms. Already have one?{' '}
                                <Link to="/login" className="hp-inline-link">
                                    Log in
                                </Link>
                            </p>
                        </div>
                        <Link
                            to="/register"
                            className="btn btn-dark px-4 text-nowrap"
                        >
                            Get started
                        </Link>
                    </div>
                )}
            </section>
        </main>
    )
}

export default HomePage
