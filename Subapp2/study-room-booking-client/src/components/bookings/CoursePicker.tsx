import { useState } from 'react'
import type { Course } from '../../types/Course'
import { MAX_BOOKING_COURSES } from '../../utils/bookingCourses'

interface CoursePickerProps {
    courses: Course[]
    value: string[]
    loading: boolean
    error: string
    onChange: (codes: string[]) => void
    onRetry: () => void
}

/** Selects up to three courses and keeps selected courses visible while searching. */
export default function CoursePicker({ courses, value, loading, error, onChange, onRetry }: CoursePickerProps) {
    const [search, setSearch] = useState('')
    const query = search.trim().toLowerCase()
    const matching = courses.filter(course => `${course.courseCode} ${course.name}`.toLowerCase().includes(query))
    const selected = courses.filter(course => value.includes(course.courseCode))
    const options = [...selected, ...matching.filter(course => !value.includes(course.courseCode))]
    const limitReached = value.length >= MAX_BOOKING_COURSES

    /** Removing a selected course is always allowed, even when the limit is reached. */
    function toggleCourse(code: string) {
        if (value.includes(code)) onChange(value.filter(item => item !== code))
        else if (!limitReached) onChange([...value, code])
    }

    return (
        <fieldset>
            <legend className="form-label fs-6">Courses (choose 1–{MAX_BOOKING_COURSES})</legend>
            <label htmlFor="course-search" className="form-label">Search courses</label>
            <input id="course-search" type="search" className="form-control mb-2"
                placeholder="Course code or name" value={search}
                disabled={loading || !!error} onChange={event => setSearch(event.target.value)} />
            <p className="form-hint text-secondary mb-2" aria-live="polite">
                {value.length} of {MAX_BOOKING_COURSES} courses selected.
                {limitReached && ' Remove a course to choose another.'}
            </p>
            {loading ? <p role="status">Loading courses…</p> : error ? (
                <div className="form-hint text-danger" role="alert">
                    {error} <button type="button" className="btn btn-sm btn-light" onClick={onRetry}>Try again</button>
                </div>
            ) : courses.length === 0 ? (
                <p className="form-hint text-secondary mb-0">No courses are registered. Contact an administrator.</p>
            ) : (
                <>
                    <div className="border rounded p-2 overflow-auto" style={{ maxHeight: 220 }}>
                        {options.map(course => {
                            const checked = value.includes(course.courseCode)
                            return (
                                <label key={course.courseCode} className="form-check d-block mb-1">
                                    <input type="checkbox" className="form-check-input" checked={checked}
                                        disabled={!checked && limitReached} onChange={() => toggleCourse(course.courseCode)} />
                                    <span className="form-check-label">{course.courseCode} – {course.name}</span>
                                </label>
                            )
                        })}
                        {matching.length === 0 && <p className="form-hint text-secondary mb-0">No courses match your search.</p>}
                    </div>
                </>
            )}
        </fieldset>
    )
}
