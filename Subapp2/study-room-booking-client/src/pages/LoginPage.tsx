import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { authPath, getReturnPath } from '../utils/returnPath'

import { login } from '../api/authApi'
import { useAuth } from '../context/useAuth'
import { errorText } from '../utils/errorHandling'
import AuthPageLayout from '../components/layout/AuthPageLayout'

/** Login form for existing student and administrator accounts. */
export default function LoginPage() {
    const [userId, setUserId] = useState('')
    const [password, setPassword] = useState('')
    const [errors, setErrors] = useState<string[]>([])
    const [saving, setSaving] = useState(false)

    const { isAuthenticated, login: setAuth } = useAuth()
    const location = useLocation()
    const navigate = useNavigate()
    const [params] = useSearchParams()
    const returnPath = getReturnPath(params)
    const successMessage = typeof location.state?.success === 'string' ? location.state.success : ''

    if (isAuthenticated) return <Navigate to="/room-overview" replace />

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()
        if (saving) return

        if (!userId.trim() || !password) {
            setErrors([!userId.trim() ? 'User ID is required.' : 'Password is required.'])
            return
        }

        setSaving(true)
        setErrors([])
        try {
            const auth = await login({ userId: userId.trim(), password })
            setAuth(auth)
            navigate(returnPath ?? '/room-overview', { replace: true })
        } catch (error) {
            setErrors([errorText(error, 'Invalid user ID or password.')])
        } finally {
            setSaving(false)
        }
    }

    return (
        <AuthPageLayout>
            <p className="auth-panel-eyebrow">Your study space</p>
            <h2>Welcome back.</h2>
            <p className="auth-panel-lead">Sign in to book rooms and join your classmates.</p>

            {successMessage && <div className="alert alert-success mt-3" role="status">{successMessage}</div>}
            {errors.length > 0 && (
                <div className="error-message mt-3" role="alert">
                    <ul className="mb-0 ps-3">
                        {errors.map((message, index) => <li key={index}>{message}</li>)}
                    </ul>
                </div>
            )}

            <form onSubmit={handleSubmit} className="auth-home-form" noValidate>
                <div className="mb-4">
                    <label className="form-label" htmlFor="user-id">User ID</label>
                    <input
                        id="user-id"
                        autoComplete="username"
                        className="form-control"
                        required
                        value={userId}
                        onChange={event => setUserId(event.target.value)}
                    />
                </div>

                <div className="mb-4">
                    <label className="form-label" htmlFor="password">Password</label>
                    <input
                        id="password"
                        autoComplete="current-password"
                        type="password"
                        className="form-control"
                        required
                        value={password}
                        onChange={event => setPassword(event.target.value)}
                    />
                </div>

                <button type="submit" className="btn btn-primary btn-lg w-100" disabled={saving}>
                    {saving ? 'Please wait…' : 'Log in'}
                </button>
                <p className="auth-panel-footer">
                    New here? <Link to={authPath('/register', returnPath)}>Create an account</Link>
                </p>
            </form>
        </AuthPageLayout>
    )
}
