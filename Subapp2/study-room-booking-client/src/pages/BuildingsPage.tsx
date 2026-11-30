import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { deleteBuilding, getBuildings } from '../api/buildingsApi'
import { useAsyncData } from '../hooks/useAsyncData'
import { errorText } from '../utils/errorHandling'

// Administrator list page for buildings. Create and edit use separate routes.
export default function BuildingsPage() {
    const location = useLocation()
    const { data, loading, error: loadError, refresh } = useAsyncData(getBuildings, 'Could not load buildings.')
    const [saving, setSaving] = useState(false)
    const [actionError, setActionError] = useState('')

    async function handleDelete(id: number, name: string) {
        if (saving || !window.confirm(`Delete "${name}"?`)) return
        setSaving(true)
        setActionError('')
        try {
            await deleteBuilding(id)
            refresh()
        } catch (cause) {
            setActionError(errorText(cause, 'Could not delete building.'))
        } finally {
            setSaving(false)
        }
    }
    // Renders the list of buildings, with links to edit or delete each one.
    return (
        <main className="container py-5">
            <nav aria-label="Breadcrumb">
                <ol className="breadcrumb small mb-3">
                    <li className="breadcrumb-item"><Link to="/admin">Admin</Link></li>
                    <li className="breadcrumb-item active" aria-current="page">Buildings</li>
                </ol>
            </nav>
            <header className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
                <div>
                    <h1 className="h2 fw-bold mb-1">Buildings</h1>
                    <p className="text-secondary mb-0">Manage buildings containing study rooms.</p>
                </div>
                <Link to="/buildings/new" className="btn btn-primary">Add building</Link>
            </header>
            {typeof location.state?.message === 'string' && (
                <div className="alert alert-success mb-3" role="status">{location.state.message}</div>
            )}
            {actionError && <div className="error-message mb-3" role="alert">{actionError}</div>}
            {loading ? <p role="status">Loading buildings…</p> : loadError ? (
                <div className="error-message" role="alert">
                    {loadError}{' '}
                    <button type="button" className="btn btn-sm btn-light" onClick={refresh}>Try again</button>
                </div>
            ) : !data?.length ? (
                <div className="card"><div className="card-body text-center py-5">
                    <p className="text-secondary mb-0">No buildings registered yet.</p>
                </div></div>
            ) : (
                <div className="row g-3">
                    {data.map(building => (
                        <div className="col-12 col-md-6 col-lg-4" key={building.id}>
                            <article className="card h-100">
                                <div className="card-body p-4">
                                    <h2 className="h5 fw-bold">{building.name}</h2>
                                    <p className="text-secondary mb-0">{building.address || 'No address registered.'}</p>
                                </div>
                                <div className="card-footer bg-transparent border-top-0 d-flex gap-2 px-4 pb-4">
                                    <Link to={`/buildings/${building.id}/edit`} className="btn btn-outline-secondary flex-grow-1">Edit</Link>
                                    <button type="button" className="btn btn-outline-danger" disabled={saving}
                                        onClick={() => handleDelete(building.id, building.name)}>Delete</button>
                                </div>
                            </article>
                        </div>
                    ))}
                </div>
            )}
        </main>
    )
}
