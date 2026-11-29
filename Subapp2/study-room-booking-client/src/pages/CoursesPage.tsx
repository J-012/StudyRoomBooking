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
    const { data, loading, error: loadError, refresh } = useAsyncData(getCourses, 'Could not load courses.')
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
            setError('Enter a valid course code, name (max 100 characters) and description (max 500 characters).')
            return
        }
        setSaving(true)
        try {
            if (editingCode === null) await createCourse({ courseCode, name, description })
            else await updateCourse(editingCode, { name, description })
            setSuccess(editingCode === null ? 'Course created.' : 'Course updated.')
            resetForm()
            refresh()
        } catch (cause) {
            setError(errorText(cause, 'Could not save the course.'))
        } finally {
            setSaving(false)
        }
    }

    /** Removes an unused course; the API rejects courses with bookings. */
    async function handleDelete(code: string) {
        if (saving || !window.confirm(`Delete course ${code}?`)) return
        setSaving(true)
        setError('')
        setSuccess('')
        try {
            await deleteCourse(code)
            if (editingCode === code) resetForm()
            setSuccess('Course deleted.')
            refresh()
        } catch (cause) {
            setError(errorText(cause, 'Could not delete the course.'))
        } finally {
            setSaving(false)
        }
    }

    return (
        <main className="container py-5">
            <Link to="/admin" className="text-secondary">Back to administration</Link>
            <h1 className="h2 fw-bold mt-2 mb-4">Courses</h1>
            {error && <div className="error-message mb-3" role="alert">{error}</div>}
            {success && <div className="alert alert-success" role="status">{success}</div>}
            <div className="row g-4">
                <div className="col-12 col-lg-4">
                    <form onSubmit={handleSubmit} className="card card-body p-4" noValidate>
                        <h2 className="h5 mb-3">{editingCode ? 'Edit course' : 'New course'}</h2>
                        <fieldset disabled={saving}>
                            <label htmlFor="course-code" className="form-label">Course code</label>
                            <input id="course-code" className="form-control mb-3" required maxLength={20}
                                value={form.courseCode} readOnly={editingCode !== null}
                                onChange={e => setForm(current => ({ ...current, courseCode: e.target.value }))} />
                            <label htmlFor="course-name" className="form-label">Name</label>
                            <input id="course-name" className="form-control mb-3" required maxLength={100}
                                value={form.name} onChange={e => setForm(current => ({ ...current, name: e.target.value }))} />
                            <label htmlFor="course-description" className="form-label">Description</label>
                            <textarea id="course-description" className="form-control mb-3" maxLength={500} rows={3}
                                value={form.description} onChange={e => setForm(current => ({ ...current, description: e.target.value }))} />
                            <button type="submit" className="btn btn-primary w-100">{saving ? 'Saving…' : 'Save course'}</button>
                            {editingCode && <button type="button" className="btn btn-light w-100 mt-2" onClick={resetForm}>Cancel</button>}
                        </fieldset>
                    </form>
                </div>
                <div className="col-12 col-lg-8">
                    {loading ? <p role="status">Loading courses…</p> : loadError ? (
                        <div className="error-message" role="alert">{loadError} <button type="button" className="btn btn-sm btn-light" onClick={refresh}>Try again</button></div>
                    ) : !data?.length ? <p className="empty-state">No courses are registered.</p> : (
                        <div className="table-responsive">
                            <table className="table align-middle">
                                <thead><tr><th>Course code</th><th>Name</th><th>Description</th><th>Actions</th></tr></thead>
                                <tbody>{data.map(course => (
                                    <tr key={course.courseCode}>
                                        <th scope="row">{course.courseCode}</th><td>{course.name}</td><td>{course.description || '–'}</td>
                                        <td><div className="d-flex gap-2">
                                            <button type="button" className="btn btn-sm btn-light" disabled={saving} onClick={() => startEditing(course)}>Edit</button>
                                            <button type="button" className="btn btn-sm btn-outline-danger" disabled={saving} onClick={() => handleDelete(course.courseCode)}>Delete</button>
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
