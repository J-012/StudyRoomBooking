import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'

import { getRooms } from '../api/roomsApi'
import { getBuildings } from '../api/buildingsApi'
import { useAuth } from '../context/useAuth'
import type { Room } from '../types/Room'
import { getDefaultBookingWindow, latestBookingDate, validateBookingTimes } from '../utils/bookingTime'
import { readTimeWindow } from '../utils/bookingForm'
import { formatDay, formatLocalDate } from '../utils/dateFormatting'
import { useAsyncData } from '../hooks/useAsyncData'
import { useAvailableRooms } from '../hooks/useAvailableRooms'
import RoomCard from '../components/rooms/RoomCard'
import type { RoomStatus } from '../components/rooms/RoomCard'
import RoomFilterPanel from '../components/rooms/RoomFilterPanel'
import type { RoomFilters } from '../components/rooms/RoomFilterPanel'

import './RoomOverviewPage.css'

/** Loads the two collections needed by the overview and its building filter. */
async function loadRoomOverview() {
    const [rooms, buildings] = await Promise.all([getRooms(), getBuildings()])
    return { rooms, buildings }
}

/**
 * Creates a fresh set of room filters. A time window in the URL (from "Change"
 * on the booking page) is used if valid; otherwise the next free quarter-hour.
 */
function createDefaultFilters(params?: URLSearchParams): RoomFilters {
    const timeWindow = (params && readTimeWindow(params)) ?? getDefaultBookingWindow()
    return { search: '', buildingId: 0, minCapacity: 0, onlyAvailable: false, ...timeWindow }
}

/** Displays rooms with combined filters and live availability. */
function RoomOverviewPage() {
    const { isAuthenticated } = useAuth()
    const [params] = useSearchParams()
    const [filters, setFilters] = useState(() => createDefaultFilters(params))
    // Today, not the initial filter date, so a date from the URL does not block earlier days.
    const [minDate] = useState(() => formatLocalDate())
    const [maxDate] = useState(() => latestBookingDate())
    const [page, setPage] = useState(1)
    const { search, buildingId, minCapacity, date, start, end, onlyAvailable } = filters
    const { data, loading, error: loadError, refresh } = useAsyncData(loadRoomOverview, 'Could not load rooms and buildings.')

    const availability = useAvailableRooms(date, start, end)
    const { loading: checking, rooms: freeRooms } = availability
    // A time that has already passed is treated like no time chosen: no statuses, no "Book" buttons.
    const timeError = validateBookingTimes(date, start, end)
    const timesValid = availability.valid && !timeError
    const ready = availability.ready && timesValid
    const availableIds = useMemo(
        () => ready ? new Set(freeRooms.map(room => room.id)) : null,
        [ready, freeRooms]
    )

    /** Converts the current availability result into a room status. */
    function statusFor(room: Room): RoomStatus {
        if (!timesValid) return null
        if (checking) return 'checking'
        if (availability.error || availableIds === null) return 'error'
        return availableIds.has(room.id) ? 'free' : 'busy'
    }

    // Never show unverified rooms while the user requests available rooms only.
    const waitingForAvailability = onlyAvailable && availableIds === null
    const filteredRooms = useMemo(() => {
        if (waitingForAvailability) return []
        const query = search.trim().toLowerCase()

        return (data?.rooms ?? [])
            .filter(room => {
                if (query && !room.roomNumber.toLowerCase().includes(query) &&
                    !room.building.toLowerCase().includes(query)) return false
                if (buildingId > 0 && room.buildingId !== buildingId) return false
                if (room.capacity < minCapacity) return false
                if (onlyAvailable && !availableIds?.has(room.id)) return false
                return true
            })
            .sort((a, b) => a.building.localeCompare(b.building, 'en-GB') ||
                a.roomNumber.localeCompare(b.roomNumber, 'en-GB', { numeric: true }))
    }, [data, search, buildingId, minCapacity, onlyAvailable, availableIds, waitingForAvailability])

    const rooms = data?.rooms ?? []
    const freeCount = availableIds === null ? null : rooms.filter(room => availableIds.has(room.id)).length
    const filtersActive = search !== '' || buildingId > 0 || minCapacity > 0 || onlyAvailable
    const pageSize = 9
    const pageCount = Math.max(1, Math.ceil(filteredRooms.length / pageSize))
    const currentPage = Math.min(page, pageCount)
    const pageRooms = filteredRooms.slice((currentPage - 1) * pageSize, currentPage * pageSize)

    /** Changes one filter without mutating the remaining values. */
    function updateFilter<K extends keyof RoomFilters>(key: K, value: RoomFilters[K]) {
        setFilters(current => ({ ...current, [key]: value }))
        setPage(1)
    }

    /** Resets all filters and selects a fresh default booking time. */
    function resetFilters() {
        setFilters(createDefaultFilters())
        setPage(1)
    }

    /** Carries the selected room and time window to the booking form, where they are locked. */
    function bookingLink(room: Room) {
        const linkParams = new URLSearchParams({ roomId: String(room.id) })
        if (timesValid) {
            linkParams.set('date', date)
            linkParams.set('start', start)
            linkParams.set('end', end)
        }
        return `/bookings/new?${linkParams}`
    }

    return (
        <main className="container py-5">
            <header className="mb-4">
                <span className="section-eyebrow">Facilities</span>
                <h1 className="h2 fw-bold mt-1 mb-2">Room overview</h1>
                <p className="text-secondary mb-0">
                    Choose when you need a room, then see which group rooms are free.
                </p>
            </header>

            {availability.error && <div className="error-message mb-4" role="alert">{availability.error} <button type="button" className="btn btn-sm btn-light" onClick={availability.refresh}>Try again</button></div>}

            <div className="row g-4">
                {/* Filter panel */}
                <div className="col-12 col-lg-3">
                    <RoomFilterPanel
                        filters={filters}
                        buildings={data?.buildings ?? []}
                        minDate={minDate}
                        maxDate={maxDate}
                        timeError={timeError}
                        timesValid={timesValid}
                        availabilityReady={ready}
                        updateFilter={updateFilter}
                    />
                </div>

                {/* Room results */}
                <div className="col-12 col-lg-9">
                    {/* Results summary */}
                    <div className="results-bar">
                        <p className="mb-0">
                            {loading ? 'Loading rooms…' : loadError ? 'Rooms could not be loaded' : waitingForAvailability ? 'Availability not confirmed' : (
                                <><strong>{filteredRooms.length}</strong> {filteredRooms.length === 1 ? 'room' : 'rooms'}</>
                            )}
                            {!loading && !loadError && timesValid && freeCount !== null && (
                                <span className="text-secondary">
                                    {' '}
                                    · {freeCount} of {rooms.length} free{' '}
                                    {formatDay(date)}, {start}–{end}
                                </span>
                            )}
                        </p>

                        {filtersActive && (
                            <button
                                type="button"
                                className="btn btn-link btn-sm text-secondary text-decoration-none p-0"
                                onClick={resetFilters}
                            >
                                Reset filters
                            </button>
                        )}
                    </div>

                    {/* Room cards */}
                    {loading ? (
                        <div className="room-grid">
                            {[0, 1, 2, 3, 4, 5].map((i) => (
                                <div
                                    key={i}
                                    className="room-card room-skeleton loading-skeleton"
                                    aria-hidden="true"
                                />
                            ))}
                        </div>
                    ) : loadError ? (
                        <div className="error-message" role="alert">
                            {loadError}{' '}
                            <button type="button" className="btn btn-sm btn-light" onClick={refresh}>Try again</button>
                        </div>
                    ) : waitingForAvailability ? (
                        <p className="text-secondary" role="status">
                            {!timesValid ? 'Choose a valid time to filter by availability.' : checking ? 'Checking room availability…' : 'Could not confirm room availability.'}
                        </p>
                    ) : filteredRooms.length === 0 ? (
                        <div className="empty-state">
                            <p className="fw-semibold text-body mb-1">
                                No rooms match your filters
                            </p>
                            <p className="mb-3">
                                Try a different time or fewer filters.
                            </p>
                            <button
                                type="button"
                                className="btn btn-light btn-sm"
                                onClick={resetFilters}
                            >
                                Reset filters
                            </button>
                        </div>
                    ) : (
                        <>
                            <div className="room-grid">
                                {pageRooms.map(room => (
                                    <RoomCard
                                        key={room.id}
                                        room={room}
                                        status={statusFor(room)}
                                        isAuthenticated={isAuthenticated}
                                        bookingHref={bookingLink(room)}
                                        timeLabel={`${start}–${end}`}
                                    />
                                ))}
                            </div>
                            {pageCount > 1 && (
                                <nav className="d-flex flex-wrap align-items-center justify-content-center gap-3 mt-4" aria-label="Room result pages">
                                    <button type="button" className="btn btn-outline-secondary btn-sm" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}>Previous</button>
                                    <span className="small" aria-live="polite">Page {currentPage} of {pageCount}</span>
                                    <button type="button" className="btn btn-outline-secondary btn-sm" disabled={currentPage === pageCount} onClick={() => setPage(currentPage + 1)}>Next</button>
                                </nav>
                            )}
                        </>
                    )}
                </div>
            </div>
        </main>
    )
}

export default RoomOverviewPage
