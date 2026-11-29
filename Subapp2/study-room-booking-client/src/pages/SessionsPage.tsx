import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

import { getOpenSessions, joinSession, leaveSession } from '../api/bookingsApi'
import { getBuildings } from '../api/buildingsApi'
import { getCourses } from '../api/coursesApi'
import type { Booking } from '../types/Booking'
import type { Building } from '../types/Building'
import type { Course } from '../types/Course'
import SessionCard from '../components/SessionCard'
import { useAsyncData } from '../hooks/useAsyncData'
import { formatBookingCourses } from '../utils/bookingCourses'
import { validateSeatFilter } from '../utils/filterValidation'
import ValidationMessage from '../components/ValidationMessage'
import { errorText } from '../utils/errorHandling'
import { useAuth } from '../context/useAuth'
import './SessionsPage.css'

interface SessionBrowseData {
    sessions: Booking[]
    buildings: Building[]
    courses: Course[]
}

async function loadSessionBrowseData(): Promise<SessionBrowseData> {
    const [sessions, buildings, courses] = await Promise.all([
        getOpenSessions(),
        getBuildings(),
        getCourses(),
    ])
    return { sessions, buildings, courses }
}

/** Lists public study sessions and supports the same filters as Subapp1. */
export default function SessionsPage() {
    const { isAuthenticated } = useAuth()
    const { data, loading, error: loadError, refresh } = useAsyncData(
        loadSessionBrowseData,
        'Could not load sessions.',
    )
    const [error, setError] = useState('')
    const [search, setSearch] = useState('')
    const [buildingId, setBuildingId] = useState(0)
    const [courseCode, setCourseCode] = useState('')
    const [date, setDate] = useState('')
    const [minSeats, setMinSeats] = useState('')
    const [busyId, setBusyId] = useState<number | null>(null)

    const seatsError = validateSeatFilter(minSeats)
    const filteredSessions = useMemo(() => {
        if (seatsError) return []
        const query = search.trim().toLowerCase()
        return (data?.sessions ?? []).filter(session => {
            const freeSeats = session.capacity - session.attendeeCount
            const matchesSearch = !query || [
                session.topic,
                session.organizerName,
                session.roomNumber,
                session.building,
                formatBookingCourses(session),
            ].some(value => value.toLowerCase().includes(query))

            if (!matchesSearch) return false
            if (buildingId > 0 && !data?.buildings.some(building =>
                building.id === buildingId && building.name === session.building)) return false
            if (courseCode && !session.courses.some(course => course.courseCode === courseCode)) return false
            if (date && session.startTime.slice(0, 10) !== date) return false
            if (minSeats && freeSeats < Number(minSeats)) return false
            return true
        })
    }, [data, search, buildingId, courseCode, date, minSeats, seatsError])

    async function changeParticipation(
        session: Booking,
        action: (id: number) => Promise<void>,
        fallback: string,
    ) {
        if (busyId !== null || loading || loadError) return
        try {
            setBusyId(session.id)
            setError('')
            await action(session.id)
        } catch (actionError) {
            setError(errorText(actionError, fallback))
        } finally {
            refresh()
            setBusyId(null)
        }
    }

    const hasFilters = Boolean(search.trim() || buildingId || courseCode || date || minSeats)
    function clearFilters() {
        setSearch('')
        setBuildingId(0)
        setCourseCode('')
        setDate('')
        setMinSeats('')
    }

    return (
        <main className="container py-5">
            <header className="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
                <div>
                    <span className="section-eyebrow">Study together</span>
                    <h1 className="h2 fw-bold mt-1 mb-2">Rooms to join</h1>
                    <p className="text-secondary mb-0">Find a public study session with a free seat.</p>
                </div>
                <Link to="/room-overview" className="btn btn-outline-secondary">Book your own room</Link>
            </header>

            {error && <div className="error-message mb-4" role="alert">{error}</div>}

            <section className="card mb-4" aria-label="Session filters">
                <div className="card-body p-3 p-md-4">
                    <div className="row g-3 align-items-end">
                        <div className="col-12 col-md-6 col-xl-3">
                            <label className="form-label" htmlFor="session-search">Search topic, host, room or course</label>
                            <input id="session-search" type="search" className="form-control"
                                placeholder="Search sessions" value={search}
                                onChange={event => setSearch(event.target.value)} />
                        </div>
                        <div className="col-6 col-md-3 col-xl-2">
                            <label className="form-label" htmlFor="session-building">Building</label>
                            <select id="session-building" className="form-select" value={buildingId}
                                onChange={event => setBuildingId(Number(event.target.value))}>
                                <option value={0}>All buildings</option>
                                {(data?.buildings ?? []).map(building =>
                                    <option key={building.id} value={building.id}>{building.name}</option>)}
                            </select>
                        </div>
                        <div className="col-6 col-md-3 col-xl-2">
                            <label className="form-label" htmlFor="session-course">Course</label>
                            <select id="session-course" className="form-select" value={courseCode}
                                onChange={event => setCourseCode(event.target.value)}>
                                <option value="">All courses</option>
                                {(data?.courses ?? []).map(course =>
                                    <option key={course.courseCode} value={course.courseCode}>{course.courseCode}</option>)}
                            </select>
                        </div>
                        <div className="col-6 col-md-4 col-xl-2">
                            <label className="form-label" htmlFor="session-date">Date</label>
                            <input id="session-date" type="date" className="form-control" value={date}
                                onChange={event => setDate(event.target.value)} />
                        </div>
                        <div className="col-6 col-md-4 col-xl-1">
                            <label className="form-label" htmlFor="session-seats">Free seats</label>
                            <input id="session-seats" type="number" min={1} max={100} className="form-control"
                                value={minSeats} aria-invalid={!!seatsError} aria-describedby="session-seats-error" onChange={event => setMinSeats(event.target.value)} />
                        </div>
                        <div className="col-12 col-md-4 col-xl-2 d-flex gap-2">
                            <button type="button" className="btn btn-outline-secondary flex-fill" onClick={clearFilters}>Clear</button>
                        </div>
                    </div>
                    <ValidationMessage id="session-seats-error" message={seatsError} className="form-hint text-danger mt-2" />
                </div>
            </section>

            {loading ? (
                <p className="text-secondary" role="status">Loading sessions…</p>
            ) : loadError ? (
                <div className="error-message" role="alert">
                    {loadError}{' '}
                    <button type="button" className="btn btn-sm btn-light" onClick={refresh}>Try again</button>
                </div>
            ) : seatsError ? (
                <p role="status">Correct the free seats filter to see matching sessions.</p>
            ) : filteredSessions.length === 0 ? (
                <div className="card">
                    <div className="card-body text-center py-5">
                        <h2 className="h5">{hasFilters ? 'No matching sessions' : 'No sessions to join yet'}</h2>
                        <p className="text-secondary mb-3">
                            {hasFilters ? 'Try another date, course or building.' : 'Public sessions with free seats will appear here.'}
                        </p>
                        {hasFilters && <button type="button" className="btn btn-outline-secondary" onClick={clearFilters}>Clear filters</button>}
                    </div>
                </div>
            ) : (
                <>
                    <p className="small text-secondary mb-3">
                        {filteredSessions.length} {filteredSessions.length === 1 ? 'session' : 'sessions'} found
                    </p>
                    <div className="row g-3">
                        {filteredSessions.map(session => (
                            <div key={session.id} className="col-12 col-md-6 col-xl-4">
                                <SessionCard
                                    session={session}
                                    isAuthenticated={isAuthenticated}
                                    busy={busyId !== null}
                                    onJoin={() => changeParticipation(session, joinSession, 'Could not join the session.')}
                                    onLeave={() => changeParticipation(session, leaveSession, 'Could not leave the session.')}
                                />
                            </div>
                        ))}
                    </div>
                </>
            )}
        </main>
    )
}
