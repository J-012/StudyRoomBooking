import { useCallback, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { createCourse, getCourses, updateCourse } from '../api/coursesApi'
import { useAsyncData } from '../hooks/useAsyncData'
import type { Course, CourseDetails, CreateCourseRequest } from '../types/Course'
import { errorText } from '../utils/errorHandling'

async function loadCourseForm(code: string | null): Promise<Course | null> {
    if (code === null) return null
    const courses = await getCourses()
    const course = courses.find(item => item.courseCode.toUpperCase() === code.toUpperCase())
    if (!course) throw new Error('Course not found.')
    return course
}

/** Creates or edits a course on a dedicated page. */
export default function CourseFormPage() {
    const { code } = useParams()
    const navigate = useNavigate()
    const load = useCallback(() => loadCourseForm(code ?? null), [code])
    const { data: course, loading, error: loadError, refresh } = useAsyncData(load, 'Could not load course.')
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState('')

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()
        if (saving) return

        const formData = new FormData(event.currentTarget)
        const courseCode = String(formData.get('courseCode') ?? '').trim().toUpperCase()
        const name = String(formData.get('name') ?? '').trim()
        const description = String(formData.get('description') ?? '').trim()
        if (code === undefined && !/^[A-Z0-9_-]{1,20}$/.test(courseCode)) {
            setError('Course code must contain 1–20 letters, numbers, hyphens, or underscores.')
            return
        }
        if (!name || name.length > 100 || description.length > 500) {
            setError('Enter a course name (max 100 characters) and description (max 500 characters).')
            return
        }

        setSaving(true)
        setError('')
        try {
            if (code === undefined) {
                const request: CreateCourseRequest = { courseCode, name, description }
                await createCourse(request)
            } else {
                const details: CourseDetails = { name, description }
                await updateCourse(course?.courseCode ?? code, details)
            }
            navigate('/courses', {
                replace: true,
                state: { message: code === undefined ? 'Course created.' : 'Course updated.' },
            })
        } catch (cause) {
            setError(errorText(cause, 'Could not save course.'))
        } finally {
            setSaving(false)
        }
    }

    const isEditing = code !== undefined

    return (
        <main className="container py-5" style={{ maxWidth: 760 }}>
            <nav aria-label="Breadcrumb">
                <ol className="breadcrumb small mb-3">
                    <li className="breadcrumb-item"><Link to="/admin">Admin</Link></li>
                    <li className="breadcrumb-item"><Link to="/courses">Courses</Link></li>
                    <li className="breadcrumb-item active" aria-current="page">{isEditing ? 'Edit course' : 'Add course'}</li>
                </ol>
            </nav>
            <h1 className="h2 fw-bold mb-4">{isEditing ? 'Edit course' : 'Add course'}</h1>
            {loading ? <p role="status">Loading course…</p> : loadError ? (
                <div className="error-message" role="alert">
                    {loadError}{' '}
                    <button type="button" className="btn btn-sm btn-light" onClick={refresh}>Try again</button>
                </div>
            ) : (
                <form className="card card-body p-4" onSubmit={handleSubmit}>
                    {error && <div className="error-message mb-3" role="alert">{error}</div>}
                    <fieldset disabled={saving}>
                        <label htmlFor="course-code" className="form-label">Course code</label>
                        <input id="course-code" name="courseCode" className="form-control mb-3" required maxLength={20}
                            readOnly={isEditing} defaultValue={course?.courseCode ?? ''} />
                        <label htmlFor="course-name" className="form-label">Name</label>
                        <input id="course-name" name="name" className="form-control mb-3" required maxLength={100}
                            defaultValue={course?.name ?? ''} />
                        <label htmlFor="course-description" className="form-label">Description</label>
                        <textarea id="course-description" name="description" className="form-control" maxLength={500} rows={4}
                            defaultValue={course?.description ?? ''} />
                        <div className="d-flex justify-content-end gap-2 mt-4">
                            <button type="button" className="btn btn-light" disabled={saving} onClick={() => navigate('/courses')}>Cancel</button>
                            <button type="submit" className="btn btn-primary">
                                {saving ? 'Saving…' : isEditing ? 'Save changes' : 'Create course'}
                            </button>
                        </div>
                    </fieldset>
                </form>
            )}
        </main>
    )
}
