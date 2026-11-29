import type { Booking, BookingRequest } from '../types/Booking'
import { apiRequest } from './apiClient'

const url = '/api/bookings'

/** Retrieves bookings accessible to the authenticated user. */
export async function getBookings(): Promise<Booking[]> {
    const response = await apiRequest(url, 'Could not load bookings.')
    return response.json()
}

/** Loads a single booking when opening the edit page directly. */
export async function getBooking(id: number): Promise<Booking> {
    const response = await apiRequest(`${url}/${id}`, 'Could not load the booking.')
    return response.json()
}

/** Retrieves upcoming sessions available for participation. */
export async function getOpenSessions(): Promise<Booking[]> {
    const response = await apiRequest(`${url}/open`, 'Could not load sessions.', {}, false, true)
    return response.json()
}

/** Creates a booking. */
export async function createBooking(booking: BookingRequest): Promise<Booking> {
    const response = await apiRequest(url, 'Could not save the booking.', {
        method: 'POST',
        body: JSON.stringify(booking),
    })
    return response.json()
}

/** Updates the selected booking. */
export async function updateBooking(id: number, booking: BookingRequest): Promise<void> {
    await apiRequest(`${url}/${id}`, 'Could not save the booking.', {
        method: 'PUT',
        body: JSON.stringify(booking),
    })
}

/** Deletes the selected booking. */
export async function deleteBooking(id: number): Promise<void> {
    await apiRequest(`${url}/${id}`, 'Could not delete the booking.', { method: 'DELETE' })
}

/** Joins an existing study session. */
export async function joinSession(id: number): Promise<void> {
    await apiRequest(`${url}/${id}/participants`, 'Could not join the session.', { method: 'POST' })
}

/** Leaves a joined study session. */
export async function leaveSession(id: number): Promise<void> {
    await apiRequest(`${url}/${id}/participants`, 'Could not leave the session.', { method: 'DELETE' })
}
