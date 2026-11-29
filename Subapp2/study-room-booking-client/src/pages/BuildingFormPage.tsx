import { useCallback, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { createBuilding, getBuildings, updateBuilding } from '../api/buildingsApi'
import { useAsyncData } from '../hooks/useAsyncData'
import type { Building, BuildingRequest } from '../types/Building'
import { errorText } from '../utils/errorHandling'

async function loadBuildingForm(id: number | null): Promise<Building | null> {
    if (id !== null && (!Number.isSafeInteger(id) || id <= 0)) throw new Error('Invalid building.')
    const buildings = await getBuildings()
    const building = id === null ? null : buildings.find(item => item.id === id)
    if (id !== null && !building) throw new Error('Building not found.')
    return building ?? null
}

/** Creates or edits a building on a dedicated page. */
export default function BuildingFormPage() {
    const { id } = useParams()
    const buildingId = id === undefined ? null : Number(id)
    const load = useCallback(() => loadBuildingForm(buildingId), [buildingId])
    const { data: building, loading, error: loadError, refresh } = useAsyncData(load, 'Could not load building.')

    return (
        <main className="container py-5" style={{ maxWidth: 760 }}>
            <nav aria-label="Breadcrumb">
                <ol className="breadcrumb small mb-3">
                    <li className="breadcrumb-item"><Link to="/admin">Admin</Link></li>
                    <li className="breadcrumb-item"><Link to="/buildings">Buildings</Link></li>
                    <li className="breadcrumb-item active" aria-current="page">{buildingId === null ? 'Add building' : 'Edit building'}</li>
                </ol>
            </nav>
            <h1 className="h2 fw-bold mb-4">{buildingId === null ? 'Add building' : 'Edit building'}</h1>
            {loading ? <p role="status">Loading building…</p> : loadError ? (
                <div className="error-message" role="alert">
                    {loadError}{' '}
                    <button type="button" className="btn btn-sm btn-light" onClick={refresh}>Try again</button>
                </div>
            ) : (
                <BuildingFormEditor key={buildingId ?? 'new'} building={building} />
            )}
        </main>
    )
}

function BuildingFormEditor({ building }: { building: Building | null }) {
    const navigate = useNavigate()
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState('')
    const [form, setForm] = useState(() => ({
        name: building?.name ?? '',
        address: building?.address ?? '',
    }))

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()
        if (saving) return
        const request: BuildingRequest = { name: form.name.trim(), address: form.address.trim() }
        if (!request.name || request.name.length > 100 || request.address.length > 200) {
            setError('Enter a building name (max 100 characters) and address (max 200 characters).')
            return
        }

        setSaving(true)
        setError('')
        try {
            if (building === null) await createBuilding(request)
            else await updateBuilding(building.id, request)
            navigate('/buildings', {
                replace: true,
                state: { message: building === null ? 'Building created.' : 'Building updated.' },
            })
        } catch (cause) {
            setError(errorText(cause, 'Could not save building.'))
        } finally {
            setSaving(false)
        }
    }

    return (
        <form className="card card-body p-4" onSubmit={handleSubmit}>
            {error && <div className="error-message mb-3" role="alert">{error}</div>}
            <fieldset disabled={saving}>
                <label className="form-label" htmlFor="building-name">Name</label>
                <input id="building-name" className="form-control mb-3" required maxLength={100}
                    value={form.name}
                    onChange={event => setForm(current => ({ ...current, name: event.target.value }))} />
                <label className="form-label" htmlFor="building-address">Address</label>
                <input id="building-address" className="form-control" maxLength={200}
                    value={form.address}
                    onChange={event => setForm(current => ({ ...current, address: event.target.value }))} />
                <div className="d-flex justify-content-end gap-2 mt-4">
                    <button type="button" className="btn btn-light" onClick={() => navigate('/buildings')}>Cancel</button>
                    <button type="submit" className="btn btn-primary">
                        {saving ? 'Saving…' : building === null ? 'Create building' : 'Save changes'}
                    </button>
                </div>
            </fieldset>
        </form>
    )
}
