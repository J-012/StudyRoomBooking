import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { readTimeWindow } from '../utils/bookingForm'

import { getRooms } from '../api/roomsApi'
import { getBuildings } from '../api/buildingsApi'
import { useAuth } from '../context/useAuth'
import type { Room } from '../types/Room'
import { getDefaultBookingWindow, latestBookingDate } from '../utils/bookingTime'
import { formatDay, formatLocalDate } from '../utils/dateFormatting'
import { validateSeatFilter } from '../utils/filterValidation'
import { useAsyncData } from '../hooks/useAsyncData'
import { useAvailableRooms } from '../hooks/useAvailableRooms'
import RoomCard from '../components/rooms/RoomCard'
import type { RoomStatus } from '../components/rooms/RoomCard'
import RoomFilterPanel from '../components/rooms/RoomFilterPanel'
import type { RoomFilters } from '../components/rooms/RoomFilterPanel'

import './RoomOverviewPage.css'

/** Loads the room catalogue and buildings used by the room filters. */
async function loadRoomOverview() {
    const [rooms, buildings] = await Promise.all([getRooms(), getBuildings()])
    return { rooms, buildings }
}

function createDefaultFilters(): RoomFilters {
    return { search: '', buildingId: 0, minCapacity: '', ...getDefaultBookingWindow(), status: 'all' }
}

/** Displays rooms using Subapp1's filters, building groups, and progressive loading. */
export default function RoomOverviewPage() {
    const { isAuthenticated } = useAuth()
    const [params] = useSearchParams()
    const [filters, setFilters] = useState(() => ({ ...createDefaultFilters(), ...readTimeWindow(params) }))
    const [pagination, setPagination] = useState<{
        filterKey: string
        visibleBuildingCount: number
        visibleRoomCounts: Record<string, number>
    }>({ filterKey: '', visibleBuildingCount: 3, visibleRoomCounts: {} })
    const minDate = formatLocalDate()
    const maxDate = latestBookingDate()
    const { search, buildingId, minCapacity, date, start, end, status } = filters
    const filterKey = JSON.stringify([search, buildingId, minCapacity, date, start, end, status])
    const currentPagination = pagination.filterKey === filterKey
        ? pagination
        : { filterKey, visibleBuildingCount: 3, visibleRoomCounts: {} }
    const { data, loading, error: loadError, refresh } = useAsyncData(loadRoomOverview, 'Could not load rooms and buildings.')
    const availability = useAvailableRooms(date, start, end)
    const { valid: timesValid, loading: checking, rooms: freeRooms, ready, validationError: timeError } = availability
    const capacityError = validateSeatFilter(minCapacity)
    const filterError = timeError || capacityError
    const availableIds = useMemo(
        () => ready ? new Set(freeRooms.map(room => room.id)) : null,
        [ready, freeRooms],
    )

    function statusFor(room: Room): RoomStatus {
        if (!timesValid) return null
        if (checking) return 'checking'
        if (availability.error || availableIds === null) return 'error'
        return availableIds.has(room.id) ? 'free' : 'busy'
    }

    const waitingForAvailability = status !== 'all' && availableIds === null && !availability.error && timesValid
    const filteredRooms = useMemo(() => {
        if (waitingForAvailability || filterError) return []
        const query = search.trim().toLowerCase()
        return (data?.rooms ?? [])
            .filter(room => {
                if (query && !room.roomNumber.toLowerCase().includes(query) &&
                    !room.building.toLowerCase().includes(query)) return false
                if (buildingId > 0 && room.buildingId !== buildingId) return false
                if (room.capacity < Number(minCapacity)) return false
                if (status !== 'all' && (availability.error || availableIds === null)) return false
                if (status === 'available' && !availableIds?.has(room.id)) return false
                if (status === 'booked' && availableIds?.has(room.id)) return false
                return true
            })
            .sort((a, b) => a.building.localeCompare(b.building, 'en') ||
                a.roomNumber.localeCompare(b.roomNumber, 'en', { numeric: true }))
    }, [data, search, buildingId, minCapacity, status, availableIds, waitingForAvailability, availability.error, filterError])

    const buildingGroups = useMemo(() => {
        const groups = new Map<string, Room[]>()
        for (const room of filteredRooms) {
            const group = groups.get(room.building) ?? []
            group.push(room)
            groups.set(room.building, group)
        }
        return [...groups.entries()].map(([name, rooms]) => ({ name, rooms }))
    }, [filteredRooms])

    const allRooms = data?.rooms ?? []
    const freeCount = availableIds === null ? null : allRooms.filter(room => availableIds.has(room.id)).length
    const filtersActive = Boolean(search || buildingId || minCapacity || status !== 'all')

    function updateFilter<K extends keyof RoomFilters>(key: K, value: RoomFilters[K]) {
        setFilters(current => ({ ...current, [key]: value }))
    }

    function resetFilters() {
        setFilters(createDefaultFilters())
    }

    function updatePagination(update: (current: typeof currentPagination) => typeof currentPagination) {
        setPagination(update(currentPagination))
    }

    function bookingLink(room: Room) {
        const params = new URLSearchParams({ roomId: String(room.id) })
        if (timesValid) {
            params.set('date', date)
            params.set('start', start)
            params.set('end', end)
        }
        return `/bookings/new?${params}`
    }

    return (
        <main className="container py-5">
            <div className="rooms-page-layout">
                <aside className="rooms-sidebar">
                    <RoomFilterPanel filters={filters} buildings={data?.buildings ?? []}
                        minDate={minDate} maxDate={maxDate} timeError={timeError} capacityError={capacityError} updateFilter={updateFilter} resetFilters={resetFilters} />
                </aside>

                <section className="rooms-results">
                    {!filterError && availability.error && (
                        <div className="error-message mb-4" role="alert">
                            {availability.error}{' '}
                            <button type="button" className="btn btn-sm btn-light" onClick={availability.refresh}>Try again</button>
                        </div>
                    )}
                    <div className="rooms-results-header">
                        <div>
                            <span className="rooms-results-eyebrow">Available spaces</span>
                            <h1>Rooms</h1>
                        </div>
                        {!filterError && !loadError && !loading && !waitingForAvailability && !(status !== 'all' && availability.error) && <span className="rooms-result-count">{filteredRooms.length} {filteredRooms.length === 1 ? 'room' : 'rooms'}</span>}
                    </div>

                    {loading ? (
                        <div className="room-grid">
                            {[0, 1, 2, 3, 4, 5].map(index =>
                                <div key={index} className="room-card room-skeleton loading-skeleton" aria-hidden="true" />)}
                        </div>
                    ) : loadError ? (
                        <div className="error-message" role="alert">
                            {loadError}{' '}
                            <button type="button" className="btn btn-sm btn-light" onClick={refresh}>Try again</button>
                        </div>
                    ) : filterError ? (
                        <div className="error-message" role="alert">
                            <strong>Check your filters before booking a room.</strong>
                            {timeError && <p className="mb-0">{timeError}</p>}
                            {capacityError && <p className="mb-0">{capacityError}</p>}
                            <button type="button" className="btn btn-sm btn-light mt-2" onClick={resetFilters}>Reset filters</button>
                        </div>
                    ) : waitingForAvailability ? (
                        <p className="text-secondary" role="status">Checking room availability…</p>
                    ) : status !== 'all' && availability.error ? (
                        <p className="text-secondary" role="status">Availability could not be verified. Please retry.</p>
                    ) : buildingGroups.length === 0 ? (
                        <div className="rooms-empty">
                            <div className="rooms-empty-icon" aria-hidden="true">⌂</div>
                            <h2>No rooms found</h2>
                            <p>Try widening your filters or choosing another date.</p>
                            {filtersActive && <button type="button" className="btn btn-room" onClick={resetFilters}>Clear filters</button>}
                        </div>
                    ) : (
                        <>
                            <div className="rooms-groups">
                                {buildingGroups.slice(0, currentPagination.visibleBuildingCount).map(group => {
                                    const limit = currentPagination.visibleRoomCounts[group.name] ?? 9
                                    const visibleRooms = group.rooms.slice(0, limit)
                                    return (
                                        <section className="room-building-group" key={group.name}>
                                            <div className="room-building-heading">
                                                <h2>{group.name}</h2>
                                                <span>{group.rooms.length} {group.rooms.length === 1 ? 'room' : 'rooms'}</span>
                                            </div>
                                            <div className="room-grid">
                                                {visibleRooms.map(room => (
                                                    <RoomCard key={room.id} room={room} status={statusFor(room)}
                                                        isAuthenticated={isAuthenticated} bookingHref={bookingLink(room)}
                                                        timeLabel={`${start}–${end}`} />
                                                ))}
                                            </div>
                                            {group.rooms.length > 9 && (
                                                <div className="rooms-load-more">
                                                    <p aria-live="polite">Showing {visibleRooms.length} of {group.rooms.length} rooms</p>
                                                    <div className="rooms-load-more-actions">
                                                        {visibleRooms.length < group.rooms.length && (
                                                            <button type="button" className="btn rooms-load-button"
                                                                onClick={() => updatePagination(current => ({
                                                                    ...current,
                                                                    visibleRoomCounts: {
                                                                        ...current.visibleRoomCounts,
                                                                        [group.name]: Math.min(limit + 9, group.rooms.length),
                                                                    },
                                                                }))}>
                                                                Load more rooms
                                                            </button>
                                                        )}
                                                        {limit > 9 && (
                                                            <button type="button" className="btn rooms-load-button"
                                                                onClick={() => updatePagination(current => ({
                                                                    ...current,
                                                                    visibleRoomCounts: { ...current.visibleRoomCounts, [group.name]: 9 },
                                                                }))}>
                                                                Show less
                                                            </button>
                                                        )}
                                                    </div>
                                                </div>
                                            )}
                                        </section>
                                    )
                                })}
                            </div>
                            {buildingGroups.length > 3 && (
                                <div className="rooms-load-more">
                                    <p aria-live="polite">
                                        Showing {Math.min(currentPagination.visibleBuildingCount, buildingGroups.length)} of {buildingGroups.length} building sections
                                    </p>
                                    {currentPagination.visibleBuildingCount < buildingGroups.length && (
                                        <button type="button" className="btn rooms-load-button"
                                            onClick={() => updatePagination(current => ({
                                                ...current,
                                                visibleBuildingCount: Math.min(current.visibleBuildingCount + 3, buildingGroups.length),
                                            }))}>
                                            Load more buildings
                                        </button>
                                    )}
                                </div>
                            )}
                        </>
                    )}

                    {!loading && !loadError && !filterError && freeCount !== null && (
                        <p className="rooms-availability-summary">
                            {freeCount} of {allRooms.length} rooms available on {formatDay(date)}, {start}–{end}
                        </p>
                    )}
                </section>
            </div>
        </main>
    )
}
