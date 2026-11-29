import { useCallback, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { createBooking, getBooking, updateBooking } from '../api/bookingsApi'
import { getCourses } from '../api/coursesApi'
import { useAsyncData } from '../hooks/useAsyncData'
import { useAvailableRooms } from '../hooks/useAvailableRooms'
import BookingFormPanel from '../components/bookings/BookingFormPanel'
import { createFormFromParams, hasLockedSelection, roomOverviewHref } from '../utils/bookingForm'
import type { BookingForm } from '../utils/bookingForm'
import { validateBookingTimes } from '../utils/bookingTime'
import { hasValidCourseSelection } from '../utils/bookingCourses'
import { errorText } from '../utils/errorHandling'
import type { Booking, BookingRequest } from '../types/Booking'
import './BookingsPage.css'

/** Loads an existing booking for a direct edit URL; new forms use room-overview parameters. */
export default function BookingFormPage() {
    const { id } = useParams()
    return <BookingFormLoader key={id ?? 'new'} id={id} />
}

/** Remounts the loader when the requested booking changes. */
function BookingFormLoader({ id }: { id: string | undefined }) {
    const [params] = useSearchParams()
    const bookingId = id === undefined ? null : Number(id)
    const locked = bookingId === null && hasLockedSelection(params)
    const loadBooking = useCallback(async () => {
        if (bookingId === null) return null
        if (!Number.isSafeInteger(bookingId) || bookingId <= 0) throw new Error('Ugyldig booking.')
        const booking = await getBooking(bookingId)
        if (!booking.canManage) throw new Error('Du kan ikke endre denne bookingen.')
        return booking
    }, [bookingId])
    const { data: booking, loading, error, refresh } = useAsyncData(loadBooking, 'Kunne ikke hente bookingen.')

    return (
        <main className="container py-5" style={{ maxWidth: 760 }}>
            {locked
                ? <Link to={roomOverviewHref(createFormFromParams(params))} className="text-secondary d-inline-block mb-3">Til romoversikten</Link>
                : <Link to="/bookings" className="text-secondary">Til bookinger</Link>}
            {!locked && (
                <header className="mt-3 mb-4">
                    <h1 className="h2 fw-bold">{bookingId === null ? 'Book et studierom' : 'Endre booking'}</h1>
                    <p className="text-secondary">Velg rom, tidspunkt, emner og tema for studieøkten.</p>
                </header>
            )}
            {loading ? <p role="status">Henter booking…</p> : error ? (
                <div className="error-message" role="alert">{error} <button type="button" className="btn btn-sm btn-light" onClick={refresh}>Prøv igjen</button></div>
            ) : (
                <BookingEditor key={bookingId ?? params.toString()} booking={booking} params={params} locked={locked} />
            )}
        </main>
    )
}

interface BookingEditorProps {
    booking: Booking | null
    params: URLSearchParams
    locked: boolean
}

/** Initializes a booking from its saved values, including legacy bookings without courses. */
function initialForm(booking: Booking | null, params: URLSearchParams): BookingForm {
    if (booking === null) return createFormFromParams(params)
    return {
        courseCodes: booking.courses.map(course => course.courseCode),
        topic: booking.topic,
        isPrivate: booking.isPrivate,
        roomId: booking.roomId,
        date: booking.startTime.slice(0, 10),
        start: booking.startTime.slice(11, 16),
        end: booking.endTime.slice(11, 16),
    }
}

/** Shares validation, availability and submit behavior between create and edit. */
function BookingEditor({ booking, params, locked }: BookingEditorProps) {
    const navigate = useNavigate()
    const [form, setForm] = useState(() => initialForm(booking, params))
    const [saving, setSaving] = useState(false)
    const [formError, setFormError] = useState('')
    const courses = useAsyncData(getCourses, 'Kunne ikke hente emner.')
    const availability = useAvailableRooms(form.date, form.start, form.end, booking?.id)
    const selectedRoomId = availability.ready && availability.rooms.some(room => room.id === form.roomId)
        ? form.roomId : 0

    function updateField<K extends keyof BookingForm>(key: K, value: BookingForm[K]) {
        setForm(current => ({ ...current, [key]: value }))
        setFormError('')
    }

    /** Confirms current availability before saving, while the API enforces all rules. */
    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()
        if (saving) return
        const timeError = validateBookingTimes(form.date, form.start, form.end)
        if (timeError) { setFormError(timeError); return }
        if (!availability.ready || selectedRoomId <= 0) {
            setFormError(booking
                ? 'Det valgte rommet er ikke ledig på dette tidspunktet. Endre tidspunkt eller opprett en ny booking for å velge et annet rom.'
                : 'Velg et ledig rom.')
            return
        }
        if (courses.loading || courses.error || !hasValidCourseSelection(form.courseCodes, courses.data ?? [])) {
            setFormError('Velg mellom ett og tre ulike, gyldige emner.'); return
        }
        if (!form.topic.trim() || form.topic.trim().length > 200) {
            setFormError('Fyll inn et tema på maksimalt 200 tegn.'); return
        }

        const request: BookingRequest = {
            courseCodes: form.courseCodes,
            topic: form.topic.trim(),
            isPrivate: form.isPrivate,
            roomId: selectedRoomId,
            startTime: `${form.date}T${form.start}`,
            endTime: `${form.date}T${form.end}`,
        }
        setSaving(true)
        setFormError('')
        try {
            if (booking === null) await createBooking(request)
            else await updateBooking(booking.id, request)
            navigate('/bookings', { replace: true, state: { message: booking === null ? 'Bookingen er opprettet.' : 'Bookingen er oppdatert.' } })
        } catch (error) {
            setFormError(errorText(error, 'Kunne ikke lagre bookingen.'))
            availability.refresh()
        } finally {
            setSaving(false)
        }
    }

    return (
        <>
            {booking && booking.courses.length === 0 && <p className="alert alert-info">Denne bookingen har tidligere brukt fritekst ({booking.subject}). Velg et emne før du lagrer.</p>}
            <BookingFormPanel
                form={form}
                isEditing={booking !== null}
                locked={locked}
                roomLabel={booking ? `${booking.roomNumber} · ${booking.building}` : null}
                changeHref={roomOverviewHref(form)}
                roomsLoading={availability.loading}
                timesValid={availability.valid}
                selectedRoomId={selectedRoomId}
                availabilityReady={availability.ready}
                availabilityError={availability.error}
                refreshAvailability={availability.refresh}
                availableRooms={availability.rooms}
                courses={courses.data ?? []}
                coursesLoading={courses.loading}
                coursesError={courses.error}
                refreshCourses={courses.refresh}
                saving={saving}
                formError={formError}
                updateField={updateField}
                handleSubmit={handleSubmit}
                cancelEditing={() => navigate(locked ? roomOverviewHref(form) : '/bookings')}
            />
        </>
    )
}
