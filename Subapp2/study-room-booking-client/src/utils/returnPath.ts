/** Keeps internal destinations across login and registration; rejects external redirects. */
export function getReturnPath(params: URLSearchParams): string | null {
    const path = params.get('returnTo')
    if (!path || !path.startsWith('/') || path.startsWith('//') || path.includes('\\')) return null
    try {
        const destination = new URL(path, window.location.origin)
        if (destination.origin !== window.location.origin || destination.pathname.startsWith('//') || ['/login', '/register'].includes(destination.pathname)) return null
        return destination.pathname + destination.search + destination.hash
    } catch {
        return null
    }
}

/** Builds an auth URL while preserving the chosen room and time. */
export function authPath(page: '/login' | '/register', destination: string | null): string {
    return destination ? `${page}?${new URLSearchParams({ returnTo: destination })}` : page
}
