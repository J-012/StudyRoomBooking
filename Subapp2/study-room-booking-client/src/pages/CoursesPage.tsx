import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { deleteCourse, getCourses } from '../api/coursesApi'
import { useAsyncData } from '../hooks/useAsyncData'
import { errorText } from '../utils/errorHandling'

//Administrator list page for courses. Create and edit use separate routes.
export default function CoursesPage() {
    const location = useLocation()
    const { data, loading, error: loadError, refresh } = useAsyncData(getCourses, 'Could not load courses.')
    const [saving, setSaving] = useState(false)
    const [actionError, setActionError] = useState('')

    async function handleDelete(courseCode: string) {
        if (saving || !window.confirm(`Delete course "${courseCode}"?`)) return
        setSaving(true)
        setActionError('')
        try {
            await deleteCourse(courseCode)
            refresh()
        } catch (cause) {
            setActionError(errorText(cause, 'Could not delete course.'))
        } finally {
            setSaving(false)
        }
    }
    // Renders the list of courses, with links to edit or delete each one.
    return (
        <main className="container py-5">
            <nav aria-label="Breadcrumb">
                <ol className="breadcrumb small mb-3">
                    <li className="breadcrumb-item"><Link to="/admin">Admin</Link></li>
                    <li className="breadcrumb-item active" aria-current="page">Courses</li>
                </ol>
            </nav>
            <header className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
                <div>
                    <h1 className="h2 fw-bold mb-1">Courses</h1>
                    <p className="text-secondary mb-0">Manage course names and descriptions.</p>
                </div>
                <Link to="/courses/new" className="btn btn-primary">Add course</Link>
            </header>
            {typeof location.state?.message === 'string' && (
                <div className="alert alert-success mb-3" role="status">{location.state.message}</div>
            )}
            {actionError && <div className="error-message mb-3" role="alert">{actionError}</div>}
            {loading ? <p role="status">Loading courses…</p> : loadError ? (
                <div className="error-message" role="alert">
                    {loadError}{' '}
                    <button type="button" className="btn btn-sm btn-light" onClick={refresh}>Try again</button>
                </div>
            ) : !data?.length ? (
                <div className="card"><div className="card-body text-center py-5">
                    <p className="text-secondary mb-0">No courses registered yet.</p>
                </div></div>
            ) : (
                <div className="table-responsive">
                    <table className="table align-middle">
                        <thead><tr><th>Course code</th><th>Name</th><th>Description</th><th>Actions</th></tr></thead>
                        <tbody>{data.map(course => (
                            <tr key={course.courseCode}>
                                <th scope="row">{course.courseCode}</th>
                                <td>{course.name}</td>
                                <td>{course.description || '–'}</td>
                                <td><div className="d-flex gap-2">
                                    <Link to={`/courses/${encodeURIComponent(course.courseCode)}/edit`} className="btn btn-sm btn-light">Edit</Link>
                                    <button type="button" className="btn btn-sm btn-outline-danger" disabled={saving}
                                        onClick={() => handleDelete(course.courseCode)}>Delete</button>
                                </div></td>
                            </tr>
                        ))}</tbody>
                    </table>
                </div>
            )}
        </main>
    )
}
