import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { authPath, getReturnPath } from '../utils/returnPath'

import { register } from '../api/authApi'
import { useAuth } from '../context/useAuth'
import { isValidEmail, validateRegistrationPassword, validateUsername } from '../utils/authValidation'
import { errorText } from '../utils/errorHandling'
import AuthPageLayout from '../components/layout/AuthPageLayout'

/** Registration form matching the login-first home design. */
export default function RegisterPage() {
    const [userId, setUserId] = useState('')
    const [fullName, setFullName] = useState('')
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')
    const [errors, setErrors] = useState<string[]>([])
    const [saving, setSaving] = useState(false)

    const { isAuthenticated } = useAuth()
    const navigate = useNavigate()
    const [params] = useSearchParams()
    const returnPath = getReturnPath(params)

    if (isAuthenticated) return <Navigate to="/room-overview" replace />

    function validate(): string[] {
        const problems: string[] = []

        const usernameError = validateUsername(userId)
        if (usernameError) problems.push(usernameError)
        if (fullName.trim().length < 3 || fullName.trim().length > 50) {
            problems.push('Name must be between 3 and 50 characters.')
        }
        if (!isValidEmail(email)) problems.push('Enter a valid email address.')
        else if (email.trim().length > 50) problems.push('Email must contain at most 50 characters.')
        problems.push(...validateRegistrationPassword(password))
        if (password !== confirmPassword) problems.push('Passwords do not match.')

        return problems
    }

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()
        if (saving) return

        const validationErrors = validate()
        if (validationErrors.length > 0) {
            setErrors(validationErrors)
            return
        }

        setSaving(true)
        setErrors([])
        try {
            await register({
                userId: userId.trim(),
                fullName: fullName.trim(),
                email: email.trim(),
                password,
            })
            const destination = returnPath
                ? `/?${new URLSearchParams({ returnTo: returnPath })}`
                : '/'
            navigate(destination, {
                replace: true,
                state: { success: 'Account created successfully. You can now log in.' },
            })
        } catch (error) {
            setErrors([errorText(error, 'Could not create account.')])
        } finally {
            setSaving(false)
        }
    }

    return (
        <AuthPageLayout>
            <p className="auth-panel-eyebrow">Get started</p>
            <h2>Create an account.</h2>
            <p className="auth-panel-lead">Join your classmates and book a space that works for you.</p>

            {errors.length > 0 && (
                <div className="error-message mt-3" role="alert">
                    <ul className="mb-0 ps-3">
                        {errors.map((message, index) => <li key={index}>{message}</li>)}
                    </ul>
                </div>
            )}

            <form onSubmit={handleSubmit} className="auth-home-form" noValidate>
                <div className="mb-3">
                    <label className="form-label" htmlFor="user-id">Username</label>
                    <input id="user-id" autoComplete="username" className="form-control" maxLength={50} required
                        value={userId} onChange={event => setUserId(event.target.value)} />
                </div>
                <div className="mb-3">
                    <label className="form-label" htmlFor="full-name">Name</label>
                    <input id="full-name" autoComplete="name" className="form-control" maxLength={50} required
                        value={fullName} onChange={event => setFullName(event.target.value)} />
                </div>
                <div className="mb-3">
                    <label className="form-label" htmlFor="email">Email</label>
                    <input id="email" autoComplete="email" type="email" className="form-control" required
                        value={email} onChange={event => setEmail(event.target.value)} />
                </div>
                <div className="mb-3">
                    <label className="form-label" htmlFor="password">Password</label>
                    <input id="password" autoComplete="new-password" type="password" className="form-control" required
                        minLength={8} value={password} onChange={event => setPassword(event.target.value)} />
                    <div className="form-text">At least 8 characters, including a lowercase letter and a number.</div>
                </div>
                <div className="mb-4">
                    <label className="form-label" htmlFor="confirm-password">Confirm password</label>
                    <input id="confirm-password" autoComplete="new-password" type="password" className="form-control" required
                        minLength={8} value={confirmPassword} onChange={event => setConfirmPassword(event.target.value)} />
                </div>
                <button type="submit" className="btn btn-primary btn-lg w-100" disabled={saving}>
                    {saving ? 'Please wait…' : 'Create account'}
                </button>
                <p className="auth-panel-footer">
                    Already have an account? <Link to={authPath('/login', returnPath)}>Log in</Link>
                </p>
            </form>
        </AuthPageLayout>
    )
}
