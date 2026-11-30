import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { getBookings, leaveSession } from '../api/bookingsApi'
import { getBuildings } from '../api/buildingsApi'
import { getCourses } from '../api/coursesApi'
import type { Booking } from '../types/Booking'
import type { Building } from '../types/Building'
import type { Course } from '../types/Course'
import BookingCourseBadges from '../components/BookingCourseBadges'
import { useAsyncData } from '../hooks/useAsyncData'
import { useCurrentTime } from '../hooks/useCurrentTime'
import { formatBookingCourses } from '../utils/bookingCourses'
import { formatDay, formatTime } from '../utils/dateFormatting'
import { errorText } from '../utils/errorHandling'

interface JoinedRoomsData {
    bookings: Booking[]
    buildings: Building[]
    courses: Course[]
}

async function loadJoinedRooms(): Promise<JoinedRoomsData> {
    const [bookings, buildings, courses] = await Promise.all([
        getBookings(),
        getBuildings(),
        getCourses(),
    ])
    return { bookings, buildings, courses }
}

function getStatus(booking: Booking, now: number): 'Upcoming' | 'In progress' | 'Completed' {
    const start = new Date(booking.startTime).getTime()
    const end = new Date(booking.endTime).getTime()
    return end <= now ? 'Completed' : start <= now ? 'In progress' : 'Upcoming'
}

// Lists sessions the current user has joined, separately from their own bookings.
export default function JoinedRoomsPage() {
    const { data, loading, error: loadError, refresh } = useAsyncData(loadJoinedRooms, 'Could not load joined rooms.')
    const [search, setSearch] = useState('')
    const [buildingId, setBuildingId] = useState(0)
    const [courseCode, setCourseCode] = useState('')
    const [date, setDate] = useState('')
    const [statusFilter, setStatusFilter] = useState('all')
    const [busyId, setBusyId] = useState<number | null>(null)
    const [actionError, setActionError] = useState('')
    const now = useCurrentTime()

    const joined = useMemo(() => (data?.bookings ?? []).filter(booking => booking.isParticipant), [data])
    const filtered = useMemo(() => {
        const query = search.trim().toLowerCase()
        return joined.filter(booking => {
            const matchesSearch = !query || [
                booking.topic,
                booking.organizerName,
                booking.roomNumber,
                booking.building,
                formatBookingCourses(booking),
            ].some(value => value.toLowerCase().includes(query))
            if (!matchesSearch) return false
            if (buildingId > 0 && !data?.buildings.some(building =>
                building.id === buildingId && building.name === booking.building)) return false
            if (courseCode && !booking.courses.some(course => course.courseCode === courseCode)) return false
            if (date && booking.startTime.slice(0, 10) !== date) return false
            if (statusFilter !== 'all' && getStatus(booking, now).toLowerCase().replace(' ', '-') !== statusFilter) return false
            return true
        })
    }, [joined, data, search, buildingId, courseCode, date, statusFilter, now])

    async function handleLeave(booking: Booking) {
        if (busyId !== null) return
        setBusyId(booking.id)
        setActionError('')
        try {
            await leaveSession(booking.id)
            refresh()
        } catch (error) {
            setActionError(errorText(error, 'Could not leave the session.'))
        } finally {
            setBusyId(null)
        }
    }
    // Clears all search and filter fields.
    function clearFilters() {
        setSearch('')
        setBuildingId(0)
        setCourseCode('')
        setDate('')
        setStatusFilter('all')
    }

    const hasFilters = Boolean(search.trim() || buildingId || courseCode || date || statusFilter !== 'all')
    // Renders the list of joined rooms, with search and filter options.
    return (
        <main className="container py-5">
            <header className="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
                <div>
                    <span className="section-eyebrow">Your study sessions</span>
                    <h1 className="h2 fw-bold mt-1 mb-2">Joined rooms</h1>
                    <p className="text-secondary mb-0">See the sessions you joined and when they take place.</p>
                </div>
                <Link to="/sessions" className="btn btn-primary">Find a room to join</Link>
            </header>

            {actionError && <div className="error-message mb-4" role="alert">{actionError}</div>}

            <section className="card mb-4" aria-label="Joined room filters">
                <div className="card-body p-3 p-md-4">
                    <div className="row g-3 align-items-end">
                        <div className="col-12 col-md-6 col-xl-3">
                            <label className="form-label" htmlFor="joined-search">Search topic, host, room or course</label>
                            <input id="joined-search" type="search" className="form-control" value={search}
                                placeholder="Search joined rooms" onChange={event => setSearch(event.target.value)} />
                        </div>
                        <div className="col-6 col-md-3 col-xl-2">
                            <label className="form-label" htmlFor="joined-building">Building</label>
                            <select id="joined-building" className="form-select" value={buildingId}
                                onChange={event => setBuildingId(Number(event.target.value))}>
                                <option value={0}>All buildings</option>
                                {(data?.buildings ?? []).map(building =>
                                    <option key={building.id} value={building.id}>{building.name}</option>)}
                            </select>
                        </div>
                        <div className="col-6 col-md-3 col-xl-2">
                            <label className="form-label" htmlFor="joined-course">Course</label>
                            <select id="joined-course" className="form-select" value={courseCode}
                                onChange={event => setCourseCode(event.target.value)}>
                                <option value="">All courses</option>
                                {(data?.courses ?? []).map(course =>
                                    <option key={course.courseCode} value={course.courseCode}>{course.courseCode}</option>)}
                            </select>
                        </div>
                        <div className="col-6 col-md-4 col-xl-2">
                            <label className="form-label" htmlFor="joined-date">Date</label>
                            <input id="joined-date" type="date" className="form-control" value={date}
                                onChange={event => setDate(event.target.value)} />
                        </div>
                        <div className="col-6 col-md-4 col-xl-1">
                            <label className="form-label" htmlFor="joined-status">Status</label>
                            <select id="joined-status" className="form-select" value={statusFilter}
                                onChange={event => setStatusFilter(event.target.value)}>
                                <option value="all">All</option>
                                <option value="upcoming">Upcoming</option>
                                <option value="in-progress">In progress</option>
                                <option value="completed">Completed</option>
                            </select>
                        </div>
                        <div className="col-12 col-md-4 col-xl-2">
                            <button type="button" className="btn btn-outline-secondary w-100" onClick={clearFilters}>Clear</button>
                        </div>
                    </div>
                </div>
            </section>

            {loading ? (
                <p className="text-secondary" role="status">Loading joined rooms…</p>
            ) : loadError ? (
                <div className="error-message" role="alert">
                    {loadError}{' '}
                    <button type="button" className="btn btn-sm btn-light" onClick={refresh}>Try again</button>
                </div>
            ) : (
                <>
                    <p className="small text-secondary mb-3">
                        {filtered.length} {filtered.length === 1 ? 'joined session' : 'joined sessions'} found
                    </p>
                    {filtered.length === 0 ? (
                        <div className="card">
                            <div className="card-body text-center py-5">
                                <h2 className="h5">{hasFilters ? 'No matching joined rooms' : 'You have not joined a room yet'}</h2>
                                <p className="text-secondary mb-3">
                                    {hasFilters ? 'Try different search or filter options.' : 'Find a public study session and join the group.'}
                                </p>
                                {hasFilters
                                    ? <button type="button" className="btn btn-outline-secondary" onClick={clearFilters}>Clear filters</button>
                                    : <Link to="/sessions" className="btn btn-primary">Rooms to join</Link>}
                            </div>
                        </div>
                    ) : (
                        <div className="row g-3">
                            {filtered.map(booking => {
                                const status = getStatus(booking, now)
                                const statusClass = status === 'Completed'
                                    ? 'bg-secondary-subtle text-secondary-emphasis'
                                    : status === 'In progress'
                                        ? 'bg-success-subtle text-success-emphasis'
                                        : 'bg-warning-subtle text-warning-emphasis'
                                return (
                                    <div key={booking.id} className="col-12 col-md-6 col-xl-4">
                                        <article className="card h-100">
                                            <div className="card-body d-flex flex-column p-3 p-md-4">
                                                <div className="d-flex justify-content-between align-items-start gap-2 mb-3">
                                                    <span className="small text-secondary">{booking.building} · Room {booking.roomNumber}</span>
                                                    <span className={`badge rounded-pill ${statusClass}`}>{status}</span>
                                                </div>
                                                <h2 className="h5 fw-bold mb-1">{booking.topic}</h2>
                                                <p className="small text-secondary mb-2">Hosted by {booking.organizerName}</p>
                                                <p className="small mb-2">{formatDay(booking.startTime)} · {formatTime(booking.startTime)}–{formatTime(booking.endTime)}</p>
                                                <BookingCourseBadges booking={booking} className="mb-3" />
                                                {status !== 'Completed' && (
                                                    <button type="button" className="btn btn-outline-danger w-100 mt-auto"
                                                        disabled={busyId !== null} onClick={() => handleLeave(booking)}>
                                                        {busyId === booking.id ? 'Please wait…' : 'Leave session'}
                                                    </button>
                                                )}
                                            </div>
                                        </article>
                                    </div>
                                )
                            })}
                        </div>
                    )}
                </>
            )}
        </main>
    )
}
