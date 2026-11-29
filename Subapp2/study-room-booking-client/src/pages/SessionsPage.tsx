import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

import {
    getOpenSessions,
    joinSession,
    leaveSession,
} from '../api/bookingsApi'

import type { Booking } from '../types/Booking'

import SessionCard from '../components/SessionCard'
import { useAsyncData } from '../hooks/useAsyncData'
import { formatBookingCourses } from '../utils/bookingCourses'
import { errorText } from '../utils/errorHandling'

import './SessionsPage.css'

/** Lists open study sessions and handles participation. */
function SessionsPage() {
    const { data, loading, error: loadError, refresh } = useAsyncData(getOpenSessions, 'Could not load sessions.')
    const [error, setError] = useState('')

    // Search filters
    const [search, setSearch] = useState('')
    const [onlyWithSpace, setOnlyWithSpace] = useState(false)

    // Tracks the session being joined or left.
    const [busyId, setBusyId] = useState<number | null>(null)

    const filteredSessions = useMemo(() => {
        const query = search.trim().toLowerCase()

        return (data ?? []).filter((session) => {
            if (
                query &&
                !formatBookingCourses(session).toLowerCase().includes(query) &&
                !session.topic.toLowerCase().includes(query)
            ) {
                return false
            }

            if (
                onlyWithSpace &&
                session.attendeeCount >= session.capacity
            ) {
                return false
            }

            return true
        })
    }, [data, search, onlyWithSpace])

    /** Joins or leaves a session and reloads its server-side state. */
    async function changeParticipation(
        session: Booking,
        action: (id: number) => Promise<void>,
        fallback: string
    ) {
        if (busyId !== null || loading || loadError) return
        try {
            setBusyId(session.id)
            setError('')

            await action(session.id)
        } catch (error) {
            setError(errorText(error, fallback))
        } finally {
            // Reload even after a failure: another student may have filled the last seat.
            refresh()
            setBusyId(null)
        }
    }

    return (
        <main className="container py-5">
            <header className="mb-4">
                <span className="section-eyebrow">Study sessions</span>
                <h1 className="h2 fw-bold mt-1 mb-2">Open sessions</h1>
                <p className="text-secondary mb-0">
                    Find a session for your course and join if there is
                    space in the room.
                </p>
            </header>

            {error && <div className="error-message mb-4" role="alert">{error}</div>}

            <section className="card mb-4" aria-label="Filters">
                <div className="card-body p-3 p-md-4">
                    <div className="row g-3 align-items-end">
                        <div className="col-12 col-md-7">
                            <label
                                className="form-label"
                                htmlFor="session-search"
                            >
                                Search
                            </label>
                            <input
                                id="session-search"
                                type="search"
                                className="form-control"
                                placeholder="Course or topic, e.g. DATA2410"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                            />
                        </div>

                        <div className="col-12 col-md-5">
                            <div className="form-check form-switch mb-2">
                                <input
                                    id="only-with-space"
                                    type="checkbox"
                                    role="switch"
                                    className="form-check-input"
                                    checked={onlyWithSpace}
                                    onChange={(e) =>
                                        setOnlyWithSpace(e.target.checked)
                                    }
                                />
                                <label
                                    className="form-check-label"
                                    htmlFor="only-with-space"
                                >
                                    Only show sessions with available seats
                                </label>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {loading ? (
                <p className="text-secondary">Loading sessions…</p>
            ) : loadError ? (
                <div className="error-message" role="alert">
                    {loadError}{' '}
                    <button type="button" className="btn btn-sm btn-light" onClick={refresh}>Try again</button>
                </div>
            ) : data?.length === 0 ? (
                <div className="card">
                    <div className="card-body text-center py-5">
                        <p className="fw-semibold mb-1">
                            No upcoming sessions
                        </p>
                        <p className="text-secondary mb-3">
                            Be the first to book a room.
                        </p>
                        <Link
                            to="/room-overview"
                            className="btn btn-primary btn-sm px-3"
                        >
                            Book a room
                        </Link>
                    </div>
                </div>
            ) : filteredSessions.length === 0 ? (
                <div className="card">
                    <div className="card-body text-center py-5">
                        <p className="fw-semibold mb-1">
                            No sessions match your filters
                        </p>
                        <p className="text-secondary mb-0">
                            Try a different search.
                        </p>
                    </div>
                </div>
            ) : (
                <>
                    <p className="text-secondary small mb-3">
                        {filteredSessions.length}{' '}
                        {filteredSessions.length === 1 ? 'session' : 'sessions'}
                    </p>

                    <div className="row g-4">
                        {filteredSessions.map((session) => (
                            <div
                                key={session.id}
                                className="col-12 col-md-6 col-lg-4"
                            >
                                <SessionCard
                                    session={session}
                                    busy={busyId !== null}
                                    onJoin={() =>
                                        changeParticipation(
                                            session,
                                            joinSession,
                                            'Could not join the session.'
                                        )
                                    }
                                    onLeave={() =>
                                        changeParticipation(
                                            session,
                                            leaveSession,
                                            'Could not leave the session.'
                                        )
                                    }
                                />
                            </div>
                        ))}
                    </div>
                </>
            )}
        </main>
    )
}

export default SessionsPage
