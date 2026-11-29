import { useCallback, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { createRoom, getRoom, updateRoom } from '../api/roomsApi'
import { getAmenities } from '../api/amenitiesApi'
import { getBuildings } from '../api/buildingsApi'
import { useAsyncData } from '../hooks/useAsyncData'
import type { Amenity } from '../types/Amenity'
import type { Building } from '../types/Building'
import type { Room, RoomRequest } from '../types/Room'
import { errorText } from '../utils/errorHandling'

interface RoomFormData {
    room: Room | null
    buildings: Building[]
    amenities: Amenity[]
}

const emptyForm: RoomRequest = { roomNumber: '', buildingId: 0, capacity: 1, amenityIds: [] }

/** Loads rooms and their selectable relationships for a new/edit room page. */
async function loadRoomFormData(roomId: number | null): Promise<RoomFormData> {
    if (roomId !== null && (!Number.isSafeInteger(roomId) || roomId <= 0)) {
        throw new Error('Invalid room.')
    }

    const [room, buildings, amenities] = await Promise.all([
        roomId === null ? Promise.resolve(null) : getRoom(roomId),
        getBuildings(),
        getAmenities(),
    ])
    return { room, buildings, amenities }
}

/** Creates or edits a room on its own admin page. */
export default function RoomFormPage() {
    const { id } = useParams()
    const navigate = useNavigate()
    const roomId = id === undefined ? null : Number(id)
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState('')
    const load = useCallback(() => loadRoomFormData(roomId), [roomId])
    const { data, loading, error: loadError, refresh } = useAsyncData(load, 'Could not load room form data.')

    async function save(request: RoomRequest) {
        if (saving) return
        if (!data) {
            setError('Room form data is not available. Reload the page and try again.')
            return
        }
        const validAmenityIds = new Set(data.amenities.map(amenity => amenity.id))
        if (!request.roomNumber || request.roomNumber.length > 20) {
            setError('Enter a room number of 1–20 characters.'); return
        }
        if (!data.buildings.some(building => building.id === request.buildingId)) {
            setError('Select an existing building.'); return
        }
        if (!Number.isInteger(request.capacity) || request.capacity < 1 || request.capacity > 100) {
            setError('Capacity must be a whole number between 1 and 100.'); return
        }
        if (request.amenityIds.some(id => !validAmenityIds.has(id))) {
            setError('One or more selected facilities no longer exist. Reload and select them again.'); return
        }

        setSaving(true)
        setError('')
        try {
            if (roomId === null) await createRoom(request)
            else await updateRoom(roomId, request)
            navigate('/rooms', {
                replace: true,
                state: { message: roomId === null ? 'Room created.' : 'Room updated.' },
            })
        } catch (cause) {
            setError(errorText(cause, 'Could not save room.'))
        } finally {
            setSaving(false)
        }
    }

    return (
        <main className="container py-4 py-md-5" style={{ maxWidth: 820 }}>
            <nav aria-label="Breadcrumb">
                <ol className="breadcrumb small mb-3">
                    <li className="breadcrumb-item"><Link to="/admin">Admin</Link></li>
                    <li className="breadcrumb-item"><Link to="/rooms">Rooms</Link></li>
                    <li className="breadcrumb-item active" aria-current="page">{roomId === null ? 'Add room' : 'Edit room'}</li>
                </ol>
            </nav>
            <h1 className="h2 fw-bold mb-4">{roomId === null ? 'Add room' : 'Edit room'}</h1>
            {loading ? <p role="status">Loading room details…</p> : loadError ? (
                <div className="error-message" role="alert">
                    {loadError}{' '}
                    <button type="button" className="btn btn-sm btn-light" onClick={refresh}>Try again</button>
                </div>
            ) : data ? (
                <RoomFormEditor
                    key={roomId ?? 'new'}
                    room={data.room}
                    buildings={data.buildings}
                    amenities={data.amenities}
                    saving={saving}
                    error={error}
                    onSave={save}
                    onCancel={() => navigate('/rooms')}
                />
            ) : null}
            {error && !data && <div className="error-message mt-3" role="alert">{error}</div>}
        </main>
    )
}

interface RoomFormEditorProps {
    room: Room | null
    buildings: Building[]
    amenities: Amenity[]
    saving: boolean
    error: string
    onSave: (request: RoomRequest) => Promise<void>
    onCancel: () => void
}

function RoomFormEditor({ room, buildings, amenities, saving, error, onSave, onCancel }: RoomFormEditorProps) {
    const [form, setForm] = useState<RoomRequest>(() => room ? {
        roomNumber: room.roomNumber,
        buildingId: room.buildingId,
        capacity: room.capacity,
        amenityIds: room.amenities.map(amenity => amenity.id),
    } : emptyForm)

    function toggleAmenity(amenityId: number) {
        setForm(current => ({
            ...current,
            amenityIds: current.amenityIds.includes(amenityId)
                ? current.amenityIds.filter(id => id !== amenityId)
                : [...current.amenityIds, amenityId],
        }))
    }

    return (
        <form className="card card-body p-4" noValidate onSubmit={event => {
            event.preventDefault()
            void onSave({ ...form, roomNumber: form.roomNumber.trim() })
        }}>
            {error && <div className="error-message mb-3" role="alert">{error}</div>}
            <fieldset disabled={saving}>
                <div className="row g-3">
                    <div className="col-12 col-md-4">
                        <label className="form-label" htmlFor="room-number">Room number</label>
                        <input id="room-number" className="form-control" required maxLength={20}
                            value={form.roomNumber}
                            onChange={event => setForm(current => ({ ...current, roomNumber: event.target.value }))} />
                    </div>
                    <div className="col-12 col-md-4">
                        <label className="form-label" htmlFor="building-id">Building</label>
                        <select id="building-id" className="form-select" required value={form.buildingId || ''}
                            onChange={event => setForm(current => ({ ...current, buildingId: Number(event.target.value) }))}>
                            <option value="">Select building</option>
                            {buildings.map(building => <option key={building.id} value={building.id}>{building.name}</option>)}
                        </select>
                    </div>
                    <div className="col-12 col-md-4">
                        <label className="form-label" htmlFor="capacity">Capacity</label>
                        <input id="capacity" className="form-control" type="number" min={1} max={100} required
                            value={form.capacity}
                            onChange={event => setForm(current => ({ ...current, capacity: Number(event.target.value) }))} />
                    </div>
                </div>
                {amenities.length > 0 && (
                    <fieldset className="mt-4">
                        <legend className="form-label fw-semibold fs-6">Facilities</legend>
                        <div className="d-flex flex-wrap gap-3">
                            {amenities.map(amenity => (
                                <div className="form-check" key={amenity.id}>
                                    <input id={`amenity-${amenity.id}`} className="form-check-input" type="checkbox"
                                        checked={form.amenityIds.includes(amenity.id)}
                                        onChange={() => toggleAmenity(amenity.id)} />
                                    <label className="form-check-label" htmlFor={`amenity-${amenity.id}`}>{amenity.name}</label>
                                </div>
                            ))}
                        </div>
                    </fieldset>
                )}
                {buildings.length === 0 && <p className="text-danger mt-3 mb-0">Create a building before adding a room.</p>}
                <div className="d-flex justify-content-end gap-2 mt-4">
                    <button type="button" className="btn btn-light" onClick={onCancel}>Cancel</button>
                    <button type="submit" className="btn btn-primary" disabled={saving || buildings.length === 0}>
                        {saving ? 'Saving…' : room ? 'Save changes' : 'Create room'}
                    </button>
                </div>
            </fieldset>
        </form>
    )
}
