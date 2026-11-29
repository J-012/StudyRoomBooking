import { useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { createRoom, deleteRoom, getRooms, updateRoom } from '../api/roomsApi'
import { getAmenities } from '../api/amenitiesApi'
import { getBuildings } from '../api/buildingsApi'
import type { Room, RoomRequest } from '../types/Room'
import { useAsyncData } from '../hooks/useAsyncData'
import { errorText } from '../utils/errorHandling'
import AmenityBadges from '../components/AmenityBadges'
import './RoomsPage.css'

const emptyForm: RoomRequest = {
    roomNumber: '',
    buildingId: 0,
    capacity: 1,
    amenityIds: [],
}
const emptyRooms: Room[] = []

/** Loads room data together with its selectable relationships. */
async function loadRoomData() {
    const [rooms, buildings, amenities] = await Promise.all([getRooms(), getBuildings(), getAmenities()])
    return { rooms, buildings, amenities }
}

/** Admin page for room management, including building and amenity relationships. */
export default function RoomsPage() {
    const [form, setForm] = useState<RoomRequest>(emptyForm)
    const [editingId, setEditingId] = useState<number | null>(null)
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState('')
    const [searchTerm, setSearchTerm] = useState('')
    const [buildingId, setBuildingId] = useState(0)
    const [minCapacity, setMinCapacity] = useState(0)
    const [amenityId, setAmenityId] = useState(0)
    const [visibleRoomCount, setVisibleRoomCount] = useState(9)
    const { data, loading, error: loadError, refresh } = useAsyncData(loadRoomData, 'Could not load room data.')
    const rooms = data?.rooms ?? emptyRooms
    const buildings = data?.buildings ?? []
    const amenities = data?.amenities ?? []
    const filteredRooms = useMemo(() => {
        const query = searchTerm.trim().toLowerCase()
        return rooms.filter(room => {
            if (query && !room.roomNumber.toLowerCase().includes(query) &&
                !room.building.toLowerCase().includes(query)) return false
            if (buildingId > 0 && room.buildingId !== buildingId) return false
            if (room.capacity < minCapacity) return false
            if (amenityId > 0 && !room.amenities.some(amenity => amenity.id === amenityId)) return false
            return true
        })
    }, [rooms, searchTerm, buildingId, minCapacity, amenityId])
    const visibleRooms = filteredRooms.slice(0, visibleRoomCount)
    const hasFilters = Boolean(searchTerm.trim() || buildingId || minCapacity || amenityId)

    function clearFilters() {
        setSearchTerm('')
        setBuildingId(0)
        setMinCapacity(0)
        setAmenityId(0)
        setVisibleRoomCount(9)
    }

    /** Resets the form to create mode. */
    function cancelEditing() {
        setEditingId(null)
        setForm(emptyForm)
    }

    /** Copies the selected room and its relationship IDs into the form. */
    function startEditing(room: Room) {
        setEditingId(room.id)
        setForm({
            roomNumber: room.roomNumber,
            buildingId: room.buildingId,
            capacity: room.capacity,
            amenityIds: room.amenities.map(amenity => amenity.id),
        })
        setError('')
    }

    /** Adds or removes an amenity ID without mutating the current state. */
    function toggleAmenity(amenityId: number) {
        setForm(current => ({
            ...current,
            amenityIds: current.amenityIds.includes(amenityId)
                ? current.amenityIds.filter(id => id !== amenityId)
                : [...current.amenityIds, amenityId],
        }))
    }

    /** Validates input before saving; the API independently validates all relationships. */
    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()
        if (saving || loading || !data) return
        if (!form.roomNumber.trim()) {
            setError('Room number is required.')
            return
        }
        if (!buildings.some(building => building.id === form.buildingId)) {
            setError('Please select a building.')
            return
        }
        if (!Number.isInteger(form.capacity) || form.capacity < 1 || form.capacity > 100) {
            setError('Capacity must be between 1 and 100.')
            return
        }

        setSaving(true)
        setError('')
        try {
            const request = { ...form, roomNumber: form.roomNumber.trim() }
            if (editingId === null) await createRoom(request)
            else await updateRoom(editingId, request)
            cancelEditing()
            refresh()
        } catch (error) {
            setError(errorText(error, 'Could not save room.'))
        } finally {
            setSaving(false)
        }
    }

    /** Deletes a confirmed room and updates the list after the API succeeds. */
    async function handleDelete(id: number) {
        if (saving || loading || !data || !window.confirm('Delete this room?')) return
        setSaving(true)
        setError('')
        try {
            await deleteRoom(id)
            if (editingId === id) cancelEditing()
            refresh()
        } catch (error) {
            setError(errorText(error, 'Could not delete room.'))
        } finally {
            setSaving(false)
        }
    }

    return (
        <main className="container py-4 py-md-5">
            <nav aria-label="Breadcrumb">
                <ol className="breadcrumb small mb-3">
                    <li className="breadcrumb-item"><Link to="/admin">Admin</Link></li>
                    <li className="breadcrumb-item active" aria-current="page">Rooms</li>
                </ol>
            </nav>
            <header className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-end gap-3 mb-4">
                <div>
                    <h1 className="h2 fw-bold mb-1">Manage rooms</h1>
                    <p className="text-secondary mb-0">Find a room, update its details, or manage amenities.</p>
                </div>
                <div className="d-flex flex-wrap gap-2">
                    <Link to="/room-overview" className="btn btn-outline-secondary">Public view</Link>
                    <a href="#room-form" className="btn btn-primary">Add room</a>
                </div>
            </header>
            {error && <div className="error-message mb-4" role="alert">{error}</div>}
            {loading ? <p className="text-secondary">Loading rooms...</p> : loadError ? (
                <div className="error-message mb-4" role="alert">
                    {loadError}{' '}
                    <button type="button" className="btn btn-sm btn-light" onClick={refresh}>Try again</button>
                </div>
            ) : (
                <>
                    <div id="room-form" className="card mb-5">
                        <div className="card-body p-4">
                            <h2 className="h5 fw-bold mb-4">{editingId === null ? 'Add Room' : 'Edit Room'}</h2>
                            <form onSubmit={handleSubmit}>
                                <fieldset disabled={saving}>
                                    <div className="row g-3">
                                        <div className="col-12 col-md-4">
                                            <label className="form-label" htmlFor="room-number">Room number</label>
                                            <input id="room-number" className="form-control" required maxLength={20}
                                                placeholder="e.g. PH170" value={form.roomNumber}
                                                onChange={event => setForm({ ...form, roomNumber: event.target.value })} />
                                        </div>
                                        <div className="col-12 col-md-4">
                                            <label className="form-label" htmlFor="building-id">Building</label>
                                            <select id="building-id" className="form-select" required value={form.buildingId || ''}
                                                onChange={event => setForm({ ...form, buildingId: Number(event.target.value) })}>
                                                <option value="">Select building</option>
                                                {buildings.map(building => <option key={building.id} value={building.id}>{building.name}</option>)}
                                            </select>
                                        </div>
                                        <div className="col-12 col-md-4">
                                            <label className="form-label" htmlFor="capacity">Capacity</label>
                                            <input id="capacity" className="form-control" type="number" min={1} max={100} required
                                                value={form.capacity} onChange={event => setForm({ ...form, capacity: Number(event.target.value) })} />
                                        </div>
                                    </div>
                                    {amenities.length > 0 && (
                                        <fieldset className="mt-4">
                                            <legend className="form-label fw-semibold fs-6">Amenities</legend>
                                            <div className="d-flex flex-wrap gap-3">
                                                {amenities.map(amenity => (
                                                    <div className="form-check" key={amenity.id}>
                                                        <input id={`amenity-${amenity.id}`} className="form-check-input" type="checkbox"
                                                            checked={form.amenityIds.includes(amenity.id)} onChange={() => toggleAmenity(amenity.id)} />
                                                        <label className="form-check-label" htmlFor={`amenity-${amenity.id}`}>{amenity.name}</label>
                                                    </div>
                                                ))}
                                            </div>
                                        </fieldset>
                                    )}
                                    <div className="d-flex gap-2 justify-content-end mt-4">
                                        {editingId !== null && <button type="button" className="btn btn-light px-4" onClick={cancelEditing}>Cancel</button>}
                                        <button type="submit" className="btn btn-primary px-4" disabled={saving || buildings.length === 0}>
                                            {saving ? 'Saving…' : editingId === null ? 'Add Room' : 'Save Changes'}
                                        </button>
                                    </div>
                                </fieldset>
                            </form>
                        </div>
                    </div>
                    <section className="card mb-4 admin-rooms-filter" role="search" aria-label="Room filters">
                        <div className="card-body p-3 p-md-4">
                            <div className="row g-3 align-items-end">
                                <div className="col-12 col-md-6 col-xl-4">
                                    <label className="form-label" htmlFor="admin-room-search">Search rooms</label>
                                    <input id="admin-room-search" type="search" className="form-control" maxLength={100}
                                        placeholder="Room number or building" value={searchTerm}
                                        onChange={event => { setSearchTerm(event.target.value); setVisibleRoomCount(9) }} />
                                </div>
                                <div className="col-6 col-md-3 col-xl-2">
                                    <label className="form-label" htmlFor="admin-room-building">Building</label>
                                    <select id="admin-room-building" className="form-select" value={buildingId}
                                        onChange={event => { setBuildingId(Number(event.target.value)); setVisibleRoomCount(9) }}>
                                        <option value={0}>All buildings</option>
                                        {buildings.map(building => <option key={building.id} value={building.id}>{building.name}</option>)}
                                    </select>
                                </div>
                                <div className="col-6 col-md-3 col-xl-2">
                                    <label className="form-label" htmlFor="admin-room-capacity">Minimum seats</label>
                                    <input id="admin-room-capacity" type="number" min={1} max={100} className="form-control"
                                        value={minCapacity || ''} placeholder="Any"
                                        onChange={event => { setMinCapacity(Number(event.target.value) || 0); setVisibleRoomCount(9) }} />
                                </div>
                                <div className="col-6 col-md-6 col-xl-2">
                                    <label className="form-label" htmlFor="admin-room-amenity">Amenity</label>
                                    <select id="admin-room-amenity" className="form-select" value={amenityId}
                                        onChange={event => { setAmenityId(Number(event.target.value)); setVisibleRoomCount(9) }}>
                                        <option value={0}>All amenities</option>
                                        {amenities.map(amenity => <option key={amenity.id} value={amenity.id}>{amenity.name}</option>)}
                                    </select>
                                </div>
                                <div className="col-6 col-md-6 col-xl-2">
                                    {hasFilters && <button type="button" className="btn btn-outline-secondary w-100" onClick={clearFilters}>Clear</button>}
                                </div>
                            </div>
                        </div>
                    </section>
                    <div className="d-flex align-items-center justify-content-between gap-2 mb-3">
                        <h2 className="h5 fw-bold mb-0">Rooms</h2>
                        <span className="text-secondary small">{filteredRooms.length} {filteredRooms.length === 1 ? 'room' : 'rooms'} found</span>
                    </div>
                    {rooms.length === 0 ? (
                        <div className="card"><div className="card-body text-center py-5">
                            <h2 className="h5 fw-bold">No study rooms available</h2>
                            <p className="text-secondary-emphasis mb-0">There are no rooms registered yet.</p>
                        </div></div>
                    ) : filteredRooms.length === 0 ? (
                        <div className="card"><div className="card-body text-center py-5">
                            <h2 className="h5 fw-bold">No matching rooms</h2>
                            <p className="text-secondary mb-3">Try a different search or clear the filters.</p>
                            <button type="button" className="btn btn-outline-secondary" onClick={clearFilters}>Clear filters</button>
                        </div></div>
                    ) : (
                        <>
                            <div className="row g-3">
                                {visibleRooms.map(room => (
                                    <div className="col-12 col-md-6 col-xl-4" key={room.id}>
                                        <article className="card admin-room-card h-100">
                                            <div className="card-body p-3 p-md-4">
                                                <div className="admin-room-card-heading">
                                                    <div>
                                                        <span className="admin-room-card-label">Study room</span>
                                                        <h3 className="admin-room-number">{room.roomNumber}</h3>
                                                    </div>
                                                    <span className="admin-room-capacity">
                                                        <strong>{room.capacity}</strong>
                                                        <span>{room.capacity === 1 ? 'seat' : 'seats'}</span>
                                                    </span>
                                                </div>
                                                <div className="admin-room-card-section">
                                                    <span className="admin-room-card-label">Building</span>
                                                    <strong className="admin-room-building">{room.building}</strong>
                                                </div>
                                                <div className="admin-room-card-section">
                                                    <span className="admin-room-card-label">Amenities</span>
                                                    {room.amenities.length === 0
                                                        ? <span className="admin-room-empty">No amenities assigned</span>
                                                        : <AmenityBadges amenities={room.amenities} className="admin-room-amenities" />}
                                                </div>
                                            </div>
                                            <div className="card-footer admin-room-card-actions d-flex gap-2 px-3 px-md-4 pb-3 pb-md-4 pt-0">
                                                <button type="button" className="btn btn-outline-secondary flex-grow-1" disabled={saving} onClick={() => startEditing(room)}>Edit</button>
                                                <button type="button" className="btn btn-outline-danger" disabled={saving} onClick={() => handleDelete(room.id)}>Delete</button>
                                            </div>
                                        </article>
                                    </div>
                                ))}
                            </div>
                            {filteredRooms.length > 9 && (
                                <div className="text-center mt-4">
                                    <p className="small text-secondary mb-2" aria-live="polite">
                                        Showing {visibleRooms.length} of {filteredRooms.length} rooms
                                    </p>
                                    {visibleRoomCount < filteredRooms.length && (
                                        <button type="button" className="btn btn-outline-secondary"
                                            onClick={() => setVisibleRoomCount(count => Math.min(count + 9, filteredRooms.length))}>
                                            Load 9 more rooms
                                        </button>
                                    )}
                                </div>
                            )}
                        </>
                    )}
                </>
            )}
        </main>
    )
}
