import { apiRequest } from './apiClient'
import type { Course, CourseDetails, CreateCourseRequest } from '../types/Course'

const url = '/api/courses'

/** Loads the course catalogue for booking forms and administration. */
export async function getCourses(): Promise<Course[]> {
    const response = await apiRequest(url, 'Kunne ikke hente emner.', {}, true)
    return response.json()
}

export async function createCourse(course: CreateCourseRequest): Promise<Course> {
    const response = await apiRequest(url, 'Kunne ikke opprette emnet.', {
        method: 'POST', body: JSON.stringify(course),
    })
    return response.json()
}

export async function updateCourse(code: string, course: CourseDetails): Promise<void> {
    await apiRequest(`${url}/${encodeURIComponent(code)}`, 'Kunne ikke oppdatere emnet.', {
        method: 'PUT', body: JSON.stringify(course),
    })
}

export async function deleteCourse(code: string): Promise<void> {
    await apiRequest(`${url}/${encodeURIComponent(code)}`, 'Kunne ikke slette emnet.', { method: 'DELETE' })
}
