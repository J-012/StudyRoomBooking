import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { authPath } from '../utils/returnPath'
import { useAuth } from '../context/useAuth'

interface ProtectedRouteProps {
    children: ReactNode
    adminOnly?: boolean
}

/** Redirects unauthorized visitors. The API independently enforces authorization. */
export default function ProtectedRoute({ children, adminOnly = false }: ProtectedRouteProps) {
    const { isAuthenticated, isAdmin } = useAuth()

    const location = useLocation()
    if (!isAuthenticated) return <Navigate to={authPath('/login', location.pathname + location.search + location.hash)} replace />
    if (adminOnly && !isAdmin) return <Navigate to="/" replace />

    return <>{children}</>
}
