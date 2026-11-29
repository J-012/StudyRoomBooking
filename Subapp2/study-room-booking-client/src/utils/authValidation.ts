/** Checks the basic email shape before sending credentials to the API. */
export function isValidEmail(email: string): boolean {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
}

/** Mirrors the current ASP.NET Identity password rules for registration. */
export function validateRegistrationPassword(password: string): string[] {
    const errors: string[] = []
    if (password.length < 6) errors.push('Password must contain at least 6 characters.')
    if (!/[a-z]/.test(password)) errors.push('Password must contain at least one lowercase letter (a–z).')
    if (!/[0-9]/.test(password)) errors.push('Password must contain at least one digit (0–9).')
    return errors
}
