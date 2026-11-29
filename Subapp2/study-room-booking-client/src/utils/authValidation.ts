/** Checks the basic email shape before sending credentials to the API. */
export function isValidEmail(email: string): boolean {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
}

/** Mirrors the current ASP.NET Identity password rules for registration. */
export function validateRegistrationPassword(password: string): string[] {
    const errors: string[] = []
    if (password.length < 8) errors.push('Password must be at least 8 characters.')
    if (!/[a-z]/.test(password)) errors.push('Password must contain at least one lowercase letter (a–z).')
    if (!/[0-9]/.test(password)) errors.push('Password must contain at least one digit (0–9).')
    return errors
}

/** Mirrors the default ASP.NET Identity username characters and registration length. */
export function validateUsername(username: string): string {
    const value = username.trim()
    if (value.length < 3 || value.length > 50) return 'Username must be between 3 and 50 characters.'
    if (!/^[a-zA-Z0-9\-._@+]+$/.test(value)) return 'Use letters, numbers, or these characters in your username: - . _ @ +.'
    return ''
}
