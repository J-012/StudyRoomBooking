import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { createCourse, deleteCourse, getCourses, updateCourse } from '../api/coursesApi'
import { useAsyncData } from '../hooks/useAsyncData'
import type { Course } from '../types/Course'
import { errorText } from '../utils/errorHandling'

const emptyForm = { courseCode: '', name: '', description: '' }

/** Admin-only course catalogue with immutable course codes. */
export default function CoursesPage() {
    const { data, loading, error: loadError, refresh } = useAsyncData(getCourses, 'Kunne ikke hente emner.')
    const [form, setForm] = useState(emptyForm)
    const [editingCode, setEditingCode] = useState<string | null>(null)
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState('')
    const [success, setSuccess] = useState('')

    function resetForm() {
        setForm(emptyForm)
        setEditingCode(null)
    }

    function startEditing(course: Course) {
        setForm({ ...course })
        setEditingCode(course.courseCode)
        setError('')
        setSuccess('')
    }

    /** Validates details and refreshes the catalogue after a successful mutation. */
    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()
        if (saving) return
        const courseCode = form.courseCode.trim().toUpperCase()
        const name = form.name.trim()
        const description = form.description.trim()
        setError('')
        setSuccess('')
        if (!/^[A-Z0-9_-]{1,20}$/.test(courseCode) || !name || name.length > 100 || description.length > 500) {
            setError('Oppgi en gyldig emnekode, navn (maks 100 tegn) og beskrivelse (maks 500 tegn).')
            return
        }
        setSaving(true)
        try {
            if (editingCode === null) await createCourse({ courseCode, name, description })
            else await updateCourse(editingCode, { name, description })
            setSuccess(editingCode === null ? 'Emnet er opprettet.' : 'Emnet er oppdatert.')
            resetForm()
            refresh()
        } catch (cause) {
            setError(errorText(cause, 'Kunne ikke lagre emnet.'))
        } finally {
            setSaving(false)
        }
    }

    /** Removes an unused course; the API rejects courses with bookings. */
    async function handleDelete(code: string) {
        if (saving || !window.confirm(`Slette emnet ${code}?`)) return
        setSaving(true)
        setError('')
        setSuccess('')
        try {
            await deleteCourse(code)
            if (editingCode === code) resetForm()
            setSuccess('Emnet er slettet.')
            refresh()
        } catch (cause) {
            setError(errorText(cause, 'Kunne ikke slette emnet.'))
        } finally {
            setSaving(false)
        }
    }

    return (
        <main className="container py-5">
            <Link to="/admin" className="text-secondary">Til administrasjon</Link>
            <h1 className="h2 fw-bold mt-2 mb-4">Emner</h1>
            {error && <div className="error-message mb-3" role="alert">{error}</div>}
            {success && <div className="alert alert-success" role="status">{success}</div>}
            <div className="row g-4">
                <div className="col-12 col-lg-4">
                    <form onSubmit={handleSubmit} className="card card-body p-4" noValidate>
                        <h2 className="h5 mb-3">{editingCode ? 'Endre emne' : 'Nytt emne'}</h2>
                        <fieldset disabled={saving}>
                            <label htmlFor="course-code" className="form-label">Emnekode</label>
                            <input id="course-code" className="form-control mb-3" required maxLength={20}
                                value={form.courseCode} readOnly={editingCode !== null}
                                onChange={e => setForm(current => ({ ...current, courseCode: e.target.value }))} />
                            <label htmlFor="course-name" className="form-label">Navn</label>
                            <input id="course-name" className="form-control mb-3" required maxLength={100}
                                value={form.name} onChange={e => setForm(current => ({ ...current, name: e.target.value }))} />
                            <label htmlFor="course-description" className="form-label">Beskrivelse</label>
                            <textarea id="course-description" className="form-control mb-3" maxLength={500} rows={3}
                                value={form.description} onChange={e => setForm(current => ({ ...current, description: e.target.value }))} />
                            <button type="submit" className="btn btn-primary w-100">{saving ? 'Lagrer…' : 'Lagre emne'}</button>
                            {editingCode && <button type="button" className="btn btn-light w-100 mt-2" onClick={resetForm}>Avbryt</button>}
                        </fieldset>
                    </form>
                </div>
                <div className="col-12 col-lg-8">
                    {loading ? <p role="status">Henter emner…</p> : loadError ? (
                        <div className="error-message" role="alert">{loadError} <button type="button" className="btn btn-sm btn-light" onClick={refresh}>Prøv igjen</button></div>
                    ) : !data?.length ? <p className="empty-state">Ingen emner er registrert.</p> : (
                        <div className="table-responsive">
                            <table className="table align-middle">
                                <thead><tr><th>Emnekode</th><th>Navn</th><th>Beskrivelse</th><th>Handlinger</th></tr></thead>
                                <tbody>{data.map(course => (
                                    <tr key={course.courseCode}>
                                        <th scope="row">{course.courseCode}</th><td>{course.name}</td><td>{course.description || '–'}</td>
                                        <td><div className="d-flex gap-2">
                                            <button type="button" className="btn btn-sm btn-light" disabled={saving} onClick={() => startEditing(course)}>Endre</button>
                                            <button type="button" className="btn btn-sm btn-outline-danger" disabled={saving} onClick={() => handleDelete(course.courseCode)}>Slett</button>
                                        </div></td>
                                    </tr>
                                ))}</tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>
        </main>
    )
}
