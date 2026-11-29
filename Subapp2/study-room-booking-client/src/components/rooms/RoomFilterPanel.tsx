import type { Building } from '../../types/Building'
import TimeSelect from '../TimeSelect'
import { earliestStartTime, endTimeAfterStartChange } from '../../utils/bookingTime'

export interface RoomFilters {
    search: string
    buildingId: number
    minCapacity: number
    date: string
    start: string
    end: string
    onlyAvailable: boolean
}

interface RoomFilterPanelProps {
    filters: RoomFilters
    buildings: Building[]
    minDate: string
    maxDate: string
    timeError: string
    timesValid: boolean
    availabilityReady: boolean
    updateFilter: <K extends keyof RoomFilters>(key: K, value: RoomFilters[K]) => void
}

const capacityOptions = [0, 2, 4, 6, 8, 10]

/**
 * Filters for the room overview. The time comes first, because which rooms
 * are relevant depends on when you need one.
 */
export default function RoomFilterPanel({ filters, buildings, minDate, maxDate, timeError, timesValid, availabilityReady, updateFilter }: RoomFilterPanelProps) {
    const { search, buildingId, minCapacity, date, start, end, onlyAvailable } = filters
    // Keep the selected building first among the available building options.
    const orderedBuildings = [...buildings].sort((a, b) =>
        Number(b.id === buildingId) - Number(a.id === buildingId) || a.name.localeCompare(b.name, 'en-GB'))

    /** Changing the start also moves the end if it would no longer be valid. */
    function changeStart(value: string) {
        updateFilter('start', value)
        updateFilter('end', endTimeAfterStartChange(value, end))
    }

    return (
        <section className="card filter-panel sticky-panel" aria-label="Filters">
            <div className="card-body p-3 p-md-4">
                {/* 1. When */}
                <span className="filter-heading">When do you need a room?</span>

                <div className="row g-3 align-items-end">
                    <div className="col-12 col-md-4 col-lg-12">
                        <label className="form-label" htmlFor="room-date">
                            Date
                        </label>
                        <input
                            id="room-date"
                            type="date"
                            className="form-control"
                            min={minDate}
                            max={maxDate}
                            value={date}
                            onChange={(e) => updateFilter('date', e.target.value)}
                        />
                    </div>

                    <div className="col-6 col-md-4 col-lg-6">
                        <label className="form-label" htmlFor="room-start">
                            Start
                        </label>
                        <TimeSelect
                            id="room-start"
                            value={start}
                            minTime={earliestStartTime(date)}
                            onChange={changeStart}
                        />
                    </div>

                    <div className="col-6 col-md-4 col-lg-6">
                        <label className="form-label" htmlFor="room-end">
                            End
                        </label>
                        <TimeSelect
                            id="room-end"
                            value={end}
                            startTime={start}
                            onChange={(value) => updateFilter('end', value)}
                        />
                    </div>

                    <div className="col-12">
                        <div className="form-check form-switch filter-switch">
                            <input
                                id="only-available"
                                type="checkbox"
                                role="switch"
                                className="form-check-input"
                                checked={onlyAvailable}
                                disabled={!onlyAvailable && (!timesValid || !availabilityReady)}
                                onChange={(e) => updateFilter('onlyAvailable', e.target.checked)}
                            />
                            <label className="form-check-label" htmlFor="only-available">
                                Show available rooms only
                            </label>
                        </div>
                    </div>
                </div>

                {timeError && (
                    <p className="text-danger small mt-2 mb-0" role="status">
                        {timeError}
                    </p>
                )}

                <hr className="my-3" />

                {/* 2. Where */}
                <span className="filter-heading">Narrow it down</span>

                <div className="row g-3">
                    <div className="col-12">
                        <label className="form-label" htmlFor="room-search">
                            Search
                        </label>
                        <input
                            id="room-search"
                            type="search"
                            className="form-control"
                            placeholder="Room number or building"
                            value={search}
                            onChange={(e) => updateFilter('search', e.target.value)}
                        />
                    </div>

                    <div className="col-6 col-lg-12">
                        <label className="form-label" htmlFor="room-building">
                            Building
                        </label>
                        <select
                            id="room-building"
                            className="form-select"
                            value={buildingId}
                            onChange={(event) => updateFilter('buildingId', Number(event.target.value))}
                        >
                            <option value={0}>All buildings</option>
                            {orderedBuildings.map((building) => (
                                <option key={building.id} value={building.id}>
                                    {building.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="col-6 col-lg-12">
                        <label className="form-label" htmlFor="room-capacity">
                            Seats
                        </label>
                        <select
                            id="room-capacity"
                            className="form-select"
                            value={minCapacity}
                            onChange={(e) => updateFilter('minCapacity', Number(e.target.value))}
                        >
                            {capacityOptions.map((value) => (
                                <option key={value} value={value}>
                                    {value === 0 ? 'Any size' : `At least ${value}`}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>
            </div>
        </section>
    )
}
