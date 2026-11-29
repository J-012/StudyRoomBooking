import { formatLocalDate } from './dateFormatting'

// Booking rules shared by the forms. The server enforces the same rules.
export const SLOT_MINUTES = 15
export const MIN_BOOKING_MINUTES = 15
export const MAX_BOOKING_MINUTES = 180
export const MAX_ADVANCE_DAYS = 14

/** Last bookable calendar date, inclusive, in the local time zone. */
export function latestBookingDate(today: Date = new Date()): string {
    const lastDay = new Date(today)
    lastDay.setDate(lastDay.getDate() + MAX_ADVANCE_DAYS)
    return formatLocalDate(lastDay)
}

/** Formats minutes since midnight as HH:mm. */
function formatMinutes(total: number): string {
    const hours = String(Math.floor(total / 60)).padStart(2, '0')
    const minutes = String(total % 60).padStart(2, '0')

    return `${hours}:${minutes}`
}

/** Converts HH:mm to minutes since midnight. */
export function toMinutes(time: string): number {
    const [hours, minutes] = time.split(':').map(Number)
    return hours * 60 + minutes
}

/** Every bookable time of day in 15-minute steps: 00:00, 00:15, … 23:45. */
export const TIME_SLOTS: readonly string[] = Array.from(
    { length: (24 * 60) / SLOT_MINUTES },
    (_, index) => formatMinutes(index * SLOT_MINUTES)
)

/** True for times on a 15-minute boundary, such as 10:00 or 10:45. */
export function isOnTimeSlot(time: string): boolean {
    return TIME_SLOTS.includes(time)
}

/**
 * Keeps the end time valid after the start time changes. A valid end time is kept;
 * otherwise it moves to one hour after the start (or as late as the day allows).
 */
export function endTimeAfterStartChange(start: string, end: string): string {
    if (!isOnTimeSlot(start)) return end

    const startMinutes = toMinutes(start)
    if (isOnTimeSlot(end)) {
        const duration = toMinutes(end) - startMinutes
        if (duration >= MIN_BOOKING_MINUTES && duration <= MAX_BOOKING_MINUTES) return end
    }

    const lastSlot = 24 * 60 - SLOT_MINUTES
    const newEnd = Math.min(startMinutes + 60, lastSlot)
    return newEnd - startMinutes >= MIN_BOOKING_MINUTES ? formatMinutes(newEnd) : ''
}

/** Formats a local time as HH:mm for time fields. */
function formatInputTime(date: Date): string {
    return formatMinutes(date.getHours() * 60 + date.getMinutes())
}

/** True if a booking at this date and start time would start before now. */
export function startsInPast(date: string, start: string): boolean {
    if (!date || !start) return false
    const startTime = new Date(`${date}T${start}`).getTime()
    return !Number.isNaN(startTime) && startTime <= Date.now()
}

/** On today's date, start times up to now cannot be chosen. Other dates have no limit. */
export function earliestStartTime(date: string): string | undefined {
    return date === formatLocalDate() ? formatInputTime(new Date()) : undefined
}

/** Returns the next quarter-hour and a one-hour default booking window. */
export function getDefaultBookingWindow() {
    const start = new Date()
    start.setSeconds(0, 0)
    start.setMinutes(Math.floor(start.getMinutes() / SLOT_MINUTES) * SLOT_MINUTES + SLOT_MINUTES)

    const end = new Date(start.getTime() + 60 * 60 * 1000)
    const date = formatLocalDate(start)

    return {
        date,
        start: formatInputTime(start),
        // The form supports a single date, so do not prefill a cross-midnight end time.
        end: formatLocalDate(end) === date ? formatInputTime(end) : '',
    }
}

/** Checks that all time fields are present and the end follows the start. */
export function hasOrderedBookingTimes(date: string, start: string, end: string): boolean {
    const timePattern = /^(?:[01]\d|2[0-3]):[0-5]\d$/
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !timePattern.test(start) || !timePattern.test(end)) return false

    // Reject normalized dates such as February 30 rather than silently accepting them.
    const day = new Date(`${date}T00:00`)
    return !Number.isNaN(day.getTime()) && formatLocalDate(day) === date && end > start
}

/** Mirrors basic server time rules for immediate form feedback. The server remains authoritative. */
export function validateBookingTimes(date: string, start: string, end: string): string {
    if (!hasOrderedBookingTimes(date, start, end)) return 'Choose a valid date and an end time after the start time.'
    if (!isOnTimeSlot(start) || !isOnTimeSlot(end)) return 'Times must be in 15-minute steps (e.g. 10:00, 10:15).'

    const duration = toMinutes(end) - toMinutes(start)
    if (duration < MIN_BOOKING_MINUTES || duration > MAX_BOOKING_MINUTES) {
        return 'A booking must last between 15 minutes and 3 hours.'
    }
    if (date > latestBookingDate()) return `You can book up to ${MAX_ADVANCE_DAYS} days in advance.`
    if (new Date(`${date}T${start}`).getTime() < Date.now()) return 'The start time cannot be in the past.'
    return ''
}
