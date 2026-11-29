import { apiRequest } from './apiClient'
import type { Course, CourseDetails, CreateCourseRequest } from '../types/Course'

const url = '/api/courses'

/** Loads the course catalogue for booking forms and administration. */
export async function getCourses(): Promise<Course[]> {
    const response = await apiRequest(url, 'Could not load courses.', {}, true)
    return response.json()
}

/** Retrieves one course for the administration form. */
export async function getCourse(code: string): Promise<Course> {
    const response = await apiRequest(`${url}/${encodeURIComponent(code)}`, 'Could not load course.')
    return response.json()
}

export async function createCourse(course: CreateCourseRequest): Promise<Course> {
    const response = await apiRequest(url, 'Could not create the course.', {
        method: 'POST', body: JSON.stringify(course),
    })
    return response.json()
}

export async function updateCourse(code: string, course: CourseDetails): Promise<void> {
    await apiRequest(`${url}/${encodeURIComponent(code)}`, 'Could not update the course.', {
        method: 'PUT', body: JSON.stringify(course),
    })
}

export async function deleteCourse(code: string): Promise<void> {
    await apiRequest(`${url}/${encodeURIComponent(code)}`, 'Could not delete the course.', { method: 'DELETE' })
}
