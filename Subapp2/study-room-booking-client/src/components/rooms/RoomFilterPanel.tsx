import { useState } from 'react'
import type { Building } from '../../types/Building'
import TimeSelect from '../TimeSelect'
import ValidationMessage from '../ValidationMessage'

export type RoomAvailabilityFilter = 'all' | 'available' | 'booked'

export interface RoomFilters {
    search: string
    buildingId: number
    minCapacity: string
    date: string
    start: string
    end: string
    status: RoomAvailabilityFilter
}

interface RoomFilterPanelProps {
    filters: RoomFilters
    buildings: Building[]
    minDate: string
    maxDate: string
    timeError: string
    capacityError: string
    updateFilter: <K extends keyof RoomFilters>(key: K, value: RoomFilters[K]) => void
    resetFilters: () => void
}

/** Presents search, availability, date, time, building, and capacity filters. */
export default function RoomFilterPanel({ filters, buildings, minDate, maxDate, timeError, capacityError, updateFilter, resetFilters }: RoomFilterPanelProps) {
    const [showAllBuildings, setShowAllBuildings] = useState(false)
    const { search, buildingId, minCapacity, date, start, end, status } = filters
    const extraBuildings = buildings.slice(5)
    const expanded = showAllBuildings || extraBuildings.some(building => building.id === buildingId)

    return (
        <section className="card filter-panel sticky-panel" aria-label="Room filters">
            <div className="card-body p-3 p-md-4">
                <div className="room-filter-heading">
                    <div><span className="rooms-filter-eyebrow">Refine</span><h2>Filters</h2></div>
                    <button type="button" className="rooms-clear-link" onClick={resetFilters}>Clear all</button>
                </div>

                <div className="room-filter-group">
                    <label className="form-label" htmlFor="room-search">Search</label>
                    <div className="rooms-search-wrap">
                        <span aria-hidden="true">⌕</span>
                        <input id="room-search" type="search" className="form-control"
                            placeholder="Room or building" value={search}
                            onChange={event => updateFilter('search', event.target.value)} />
                    </div>
                </div>

                <div className="room-filter-group">
                    <span className="form-label d-block">Availability</span>
                    <div className="rooms-filter-chips" role="group" aria-label="Availability filter">
                        {([
                            ['all', 'All'],
                            ['available', 'Available'],
                            ['booked', 'Booked'],
                        ] as const).map(([value, label]) => (
                            <button type="button" key={value}
                                className={`rooms-filter-chip${status === value ? ' active' : ''}`}
                                aria-pressed={status === value}
                                onClick={() => updateFilter('status', value)}>
                                {label}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="room-filter-group">
                    <label className="form-label" htmlFor="room-date">Date</label>
                    <input id="room-date" type="date" min={minDate} max={maxDate} className="form-control" value={date}
                        aria-invalid={!!timeError} aria-describedby="room-time-error"
                        onChange={event => updateFilter('date', event.target.value)} />
                </div>

                <div className="room-filter-group">
                    <div className="row g-2">
                        <div className="col-6">
                            <label className="form-label" htmlFor="room-start">Start</label>
                            <TimeSelect id="room-start" value={start}
                                onChange={value => updateFilter('start', value)} invalid={!!timeError} describedBy="room-time-error" />
                        </div>
                        <div className="col-6">
                            <label className="form-label" htmlFor="room-end">End</label>
                            <TimeSelect id="room-end" value={end}
                                onChange={value => updateFilter('end', value)} invalid={!!timeError} describedBy="room-time-error" />
                        </div>
                    </div>
                </div>

                <ValidationMessage id="room-time-error" message={timeError} className="form-hint text-danger mb-3" />

                <div className="room-filter-group">
                    <span className="form-label d-block">Building</span>
                    <div className="rooms-building-chips" role="group" aria-label="Building filter">
                        <button type="button" className={`rooms-filter-chip${buildingId === 0 ? ' active' : ''}`}
                            aria-pressed={buildingId === 0} onClick={() => updateFilter('buildingId', 0)}>
                            All buildings
                        </button>
                        {buildings.slice(0, 5).map(building => (
                            <button type="button" key={building.id}
                                className={`rooms-filter-chip${buildingId === building.id ? ' active' : ''}`}
                                aria-pressed={buildingId === building.id}
                                onClick={() => updateFilter('buildingId', building.id)}>
                                {building.name}
                            </button>
                        ))}
                        {expanded && extraBuildings.map(building => (
                            <button type="button" key={building.id}
                                className={`rooms-filter-chip${buildingId === building.id ? ' active' : ''}`}
                                aria-pressed={buildingId === building.id}
                                onClick={() => updateFilter('buildingId', building.id)}>
                                {building.name}
                            </button>
                        ))}
                        {extraBuildings.length > 0 && (
                            <button type="button" className="rooms-load-link"
                                onClick={() => setShowAllBuildings(value => !value)}>
                                {expanded ? 'Show fewer' : `Load more (${extraBuildings.length})`}
                            </button>
                        )}
                    </div>
                </div>

                <div className="room-filter-group">
                    <label className="form-label" htmlFor="room-capacity">Minimum capacity</label>
                    <input id="room-capacity" type="number" min={1} max={100} step={1} className="form-control"
                        placeholder="Number of seats" value={minCapacity}
                        aria-invalid={!!capacityError} aria-describedby="room-capacity-error"
                        onChange={event => updateFilter('minCapacity', event.target.value)} />
                    <ValidationMessage id="room-capacity-error" message={capacityError} />
                </div>
                <p className="rooms-auto-update mb-0">Results update automatically</p>
            </div>
        </section>
    )
}
