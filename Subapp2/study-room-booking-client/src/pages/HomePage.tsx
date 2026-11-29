import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import LoginPage from './LoginPage'

/** Anonymous visitors start at login; signed-in visitors go straight to rooms. */
export default function HomePage() {
    const { isAuthenticated } = useAuth()
    return isAuthenticated ? <Navigate to="/room-overview" replace /> : <LoginPage />
}
