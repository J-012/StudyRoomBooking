/** Authentication response containing a JWT and display information. */
export interface AuthResponse {
    token: string
    email: string
    userId?: string
    fullName: string
    role: string
}

/** Credentials sent to the login endpoint. */
export interface LoginRequest {
    userId: string
    password: string
}

/** Information required to register a student account. */
export interface RegisterRequest {
    userId: string
    fullName: string
    email: string
    password: string
}
