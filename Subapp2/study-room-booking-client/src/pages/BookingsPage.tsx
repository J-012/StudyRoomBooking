import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { deleteBooking, getBookings } from '../api/bookingsApi'
import { useAuth } from '../context/useAuth'
import { useAsyncData } from '../hooks/useAsyncData'
import BookingRow from '../components/bookings/BookingRow'
import { errorText } from '../utils/errorHandling'
import './BookingsPage.css'

/** Displays the user's schedule (all bookings for administrators). */
export default function BookingsPage() {
    const [params] = useSearchParams()
    // Old room links remain valid after separating the form and list.
    if (params.has('roomId')) return <Navigate to={`/bookings/new?${params}`} replace />
    return <BookingList />
}

function BookingList() {
    const { isAdmin } = useAuth()
    const navigate = useNavigate()
    const location = useLocation()
    const [success, setSuccess] = useState<string>(() => typeof location.state?.message === 'string' ? location.state.message : '')
    const { data, loading, error, refresh } = useAsyncData(getBookings, 'Kunne ikke hente bookinger.')
    const [saving, setSaving] = useState(false)
    const [actionError, setActionError] = useState('')
    const [showPast, setShowPast] = useState(false)
    const [now, setNow] = useState(Date.now)

    // Keep upcoming and past bookings accurate while the page is open.
    useEffect(() => {
        const timer = window.setInterval(() => setNow(Date.now()), 30_000)
        return () => window.clearInterval(timer)
    }, [])

    const { upcoming, past } = useMemo(() => {
        const sorted = (data ?? [])
            .filter(booking => isAdmin || booking.isOrganizer)
            .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime())
        return {
            upcoming: sorted.filter(booking => new Date(booking.endTime).getTime() >= now),
            past: sorted.filter(booking => new Date(booking.endTime).getTime() < now).reverse(),
        }
    }, [data, now, isAdmin])

    /** Deletes a booking and reloads the list independently of the mutation. */
    async function handleDelete(id: number) {
        if (saving || loading || !window.confirm('Vil du slette denne bookingen?')) return
        setSaving(true)
        setActionError('')
        setSuccess('')
        try {
            await deleteBooking(id)
            setSuccess('Bookingen er slettet.')
            refresh()
        } catch (error) {
            setActionError(errorText(error, 'Kunne ikke slette bookingen.'))
        } finally {
            setSaving(false)
        }
    }

    return (
        <main className="container py-5">
            <header className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
                <div>
                    <span className="section-eyebrow">Studieøkter</span>
                    <h1 className="h2 fw-bold mt-1 mb-2">{isAdmin ? 'Alle bookinger' : 'Mine bookinger'}</h1>
                    <p className="text-secondary mb-0">Hold oversikt over kommende og tidligere økter.</p>
                </div>
                <div className="d-flex flex-wrap gap-2">
                    {!isAdmin && <Link to="/joined-rooms" className="btn btn-outline-secondary">Joined rooms</Link>}
                    <Link to="/room-overview" className="btn btn-primary">Find a room</Link>
                </div>
            </header>
            {actionError && <div className="error-message mb-4" role="alert">{actionError}</div>}
            {success && <div className="alert alert-success" role="status">{success} <button type="button" className="btn btn-sm btn-light" onClick={() => { setSuccess(''); navigate('.', { replace: true, state: null }) }}>Lukk</button></div>}
            <h2 className="section-title mb-3">Kommende økter</h2>
            {loading ? <p role="status">Henter bookinger…</p> : error ? (
                <div className="error-message" role="alert">{error} <button type="button" className="btn btn-sm btn-light" onClick={refresh}>Prøv igjen</button></div>
            ) : upcoming.length === 0 ? (
                <div className="empty-state"><p className="fw-semibold mb-1">Ingen kommende økter</p><Link to="/room-overview">Finn et ledig rom</Link></div>
            ) : (
                <ul className="booking-list">
                    {upcoming.map(booking => <BookingRow key={booking.id} booking={booking} busy={saving}
                        isPast={false} onEdit={() => navigate(`/bookings/${booking.id}/edit`)} onDelete={() => handleDelete(booking.id)} />)}
                </ul>
            )}
            {!loading && !error && past.length > 0 && (
                <section className="mt-4">
                    <button type="button" className="btn btn-link text-secondary text-decoration-none p-0" onClick={() => setShowPast(value => !value)}>
                        {showPast ? 'Skjul' : 'Vis'} tidligere økter ({past.length})
                    </button>
                    {showPast && <ul className="booking-list mt-3">{past.map(booking => <BookingRow key={booking.id} booking={booking} busy={saving}
                        isPast onEdit={() => {}} onDelete={() => handleDelete(booking.id)} />)}</ul>}
                </section>
            )}
        </main>
    )
}
