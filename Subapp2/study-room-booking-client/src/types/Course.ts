/** A course with its stable academic identifier. */
export interface Course {
    courseCode: string
    name: string
    description: string
}

export interface CourseDetails {
    name: string
    description: string
}

export interface CreateCourseRequest extends CourseDetails {
    courseCode: string
}
