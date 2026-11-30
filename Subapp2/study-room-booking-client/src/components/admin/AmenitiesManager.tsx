import { useState } from 'react'
import type { FormEvent } from 'react'
import { createAmenity, deleteAmenity, updateAmenity } from '../../api/amenitiesApi'
import type { Amenity, AmenityRequest } from '../../types/Amenity'
import { errorText } from '../../utils/errorHandling'

interface AmenitiesManagerProps {
    amenities: Amenity[]
    refresh: () => void
}

const emptyForm: AmenityRequest = { name: '', description: '' }

// Provides amenity CRUD inside the room administration page.
export default function AmenitiesManager({ amenities, refresh }: AmenitiesManagerProps) {
    const [form, setForm] = useState<AmenityRequest>(emptyForm)
    const [editingId, setEditingId] = useState<number | null>(null)
    const [formOpen, setFormOpen] = useState(false)
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState('')
    const [success, setSuccess] = useState('')

    function resetForm() {
        setForm(emptyForm)
        setEditingId(null)
        setFormOpen(false)
    }

    function startEditing(amenity: Amenity) {
        setForm({ name: amenity.name, description: amenity.description ?? '' })
        setEditingId(amenity.id)
        setFormOpen(true)
        setError('')
        setSuccess('')
    }
    // Handles form submission for creating or updating an amenity.
    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()
        if (saving) return

        const request = { name: form.name.trim(), description: form.description.trim() }
        if (!request.name || request.name.length > 50) {
            setError('Enter a facility name of 1–50 characters.'); return
        }
        if (request.description.length > 200) {
            setError('The description cannot exceed 200 characters.'); return
        }

        setSaving(true)
        setError('')
        setSuccess('')
        try {
            if (editingId === null) await createAmenity(request)
            else await updateAmenity(editingId, request)
            resetForm()
            setSuccess(editingId === null ? 'Facility created.' : 'Facility updated.')
            refresh()
        } catch (cause) {
            setError(errorText(cause, 'Could not save facility.'))
        } finally {
            setSaving(false)
        }
    }
    // Handles the deletion of an amenity after user confirmation.
    async function handleDelete(amenity: Amenity) {
        if (saving || !window.confirm(`Delete "${amenity.name}"?`)) return
        setSaving(true)
        setError('')
        setSuccess('')
        try {
            await deleteAmenity(amenity.id)
            if (editingId === amenity.id) resetForm()
            setSuccess('Facility deleted.')
            refresh()
        } catch (cause) {
            setError(errorText(cause, 'Could not delete facility.'))
        } finally {
            setSaving(false)
        }
    }
    // Renders the amenities management section
    return (
        <section id="amenities" className="mt-5" aria-labelledby="amenities-heading">
            <header className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-3">
                <div>
                    <h2 id="amenities-heading" className="h4 fw-bold mb-1">Manage facilities</h2>
                    <p className="text-secondary mb-0">Create and edit facilities available for rooms.</p>
                </div>
                <button type="button" className="btn btn-primary" onClick={() => {
                    setForm(emptyForm)
                    setEditingId(null)
                    setFormOpen(true)
                    setError('')
                    setSuccess('')
                }}>
                    Add facility
                </button>
            </header>

            {error && <div className="error-message mb-3" role="alert">{error}</div>}
            {success && <div className="alert alert-success mb-3" role="status">{success}</div>}

            {formOpen && (
                <form className="card card-body p-4 mb-4" onSubmit={handleSubmit} noValidate>
                    <h3 className="h5 mb-3">{editingId === null ? 'New facility' : 'Edit facility'}</h3>
                    <fieldset disabled={saving}>
                        <div className="row g-3">
                            <div className="col-12 col-md-5">
                                <label className="form-label" htmlFor="amenity-name">Name</label>
                                <input id="amenity-name" className="form-control" required maxLength={50}
                                    value={form.name}
                                    onChange={event => setForm(current => ({ ...current, name: event.target.value }))} />
                            </div>
                            <div className="col-12 col-md-7">
                                <label className="form-label" htmlFor="amenity-description">Description</label>
                                <input id="amenity-description" className="form-control" maxLength={200}
                                    value={form.description}
                                    onChange={event => setForm(current => ({ ...current, description: event.target.value }))} />
                            </div>
                        </div>
                        <div className="d-flex justify-content-end gap-2 mt-3">
                            <button type="button" className="btn btn-light" onClick={resetForm}>Cancel</button>
                            <button type="submit" className="btn btn-primary">
                                {saving ? 'Saving…' : editingId === null ? 'Create facility' : 'Save changes'}
                            </button>
                        </div>
                    </fieldset>
                </form>
            )}
            
            {amenities.length === 0 ? (
                <p className="text-secondary">No facilities registered yet.</p>
            ) : (
                <div className="row g-3">
                    {amenities.map(amenity => (
                        <div className="col-12 col-md-6 col-lg-4" key={amenity.id}>
                            <article className="card h-100">
                                <div className="card-body">
                                    <h3 className="h6 fw-bold">{amenity.name}</h3>
                                    <p className="text-secondary mb-0">{amenity.description || 'No description.'}</p>
                                </div>
                                <div className="card-footer bg-transparent border-top-0 d-flex gap-2">
                                    <button type="button" className="btn btn-sm btn-outline-secondary flex-grow-1"
                                        disabled={saving} onClick={() => startEditing(amenity)}>Edit</button>
                                    <button type="button" className="btn btn-sm btn-outline-danger"
                                        disabled={saving} onClick={() => handleDelete(amenity)}>Delete</button>
                                </div>
                            </article>
                        </div>
                    ))}
                </div>
            )}
        </section>
    )
}
