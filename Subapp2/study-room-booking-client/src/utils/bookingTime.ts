import { formatLocalDate } from './dateFormatting'

export const MAX_ADVANCE_DAYS = 14
export const MIN_BOOKING_MINUTES = 15
export const MAX_BOOKING_MINUTES = 180

const quarterHourTimePattern = /^(?:[01]\d|2[0-3]):(?:00|15|30|45)$/

/** Last bookable calendar date, inclusive, in the local time zone. */
export function latestBookingDate(today: Date = new Date()): string {
    const lastDay = new Date(today)
    lastDay.setDate(lastDay.getDate() + MAX_ADVANCE_DAYS)
    return formatLocalDate(lastDay)
}

/** Formats a local time as HH:mm for HTML time inputs. */
function formatInputTime(date: Date): string {
    const hours = String(date.getHours()).padStart(2, '0')
    const minutes = String(date.getMinutes()).padStart(2, '0')

    return `${hours}:${minutes}`
}

/** True when a booking at this date and start time would start before now. */
export function startsInPast(date: string, start: string): boolean {
    if (!date || !start) return false
    const startTime = new Date(`${date}T${start}`).getTime()
    return !Number.isNaN(startTime) && startTime <= Date.now()
}

/** Returns the next quarter-hour and a one-hour default booking window. */
export function getDefaultBookingWindow() {
    const start = new Date()
    start.setSeconds(0, 0)
    start.setMinutes(Math.floor(start.getMinutes() / 15) * 15 + 15)

    let end = new Date(start.getTime() + 60 * 60 * 1000)
    if (formatLocalDate(end) !== formatLocalDate(start)) {
        start.setDate(start.getDate() + 1)
        start.setHours(0, 0, 0, 0)
        end = new Date(start.getTime() + 60 * 60 * 1000)
    }
    const date = formatLocalDate(start)

    return {
        date,
        start: formatInputTime(start),
        end: formatInputTime(end),
    }
}

/** Checks that all time fields are present and the end follows the start. */
export function hasOrderedBookingTimes(date: string, start: string, end: string): boolean {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)
        || !isOnTimeSlot(start)
        || !isOnTimeSlot(end)) return false

    // Reject normalized dates such as February 30 rather than silently accepting them.
    const day = new Date(`${date}T00:00`)
    return !Number.isNaN(day.getTime()) && formatLocalDate(day) === date && end > start
}

/** True when a time is on a 15-minute boundary. */
export function isOnTimeSlot(time: string): boolean {
    return quarterHourTimePattern.test(time)
}

/** Converts an HH:mm time to minutes after midnight. */
export function toMinutes(time: string): number {
    const [hours, minutes] = time.split(':').map(Number)
    return hours * 60 + minutes
}

/** Mirrors basic server time rules for immediate form feedback. The server remains authoritative. */
export function validateBookingTimes(date: string, start: string, end: string): string {
    if (!hasOrderedBookingTimes(date, start, end)) {
        return 'Choose a valid date and times in 15-minute increments, with the end time after the start time.'
    }

    const startDate = new Date(`${date}T${start}`)
    const endDate = new Date(`${date}T${end}`)
    const duration = (endDate.getTime() - startDate.getTime()) / 60_000
    if (duration < MIN_BOOKING_MINUTES || duration > MAX_BOOKING_MINUTES) return 'A booking must last between 15 minutes and 3 hours.'
    if (date > latestBookingDate()) return `You can book up to ${MAX_ADVANCE_DAYS} days in advance.`
    if (startDate.getTime() < Date.now()) return 'The start time cannot be in the past.'
    return ''
}
