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
    return isValidBookingDate(date) && isOnTimeSlot(start) && isOnTimeSlot(end) && end > start
}

/** Rejects missing or normalized dates such as February 30. */
function isValidBookingDate(date: string): boolean {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false
    const day = new Date(`${date}T00:00`)
    return !Number.isNaN(day.getTime()) && formatLocalDate(day) === date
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

/** Mirrors server time rules for immediate feedback. The server remains authoritative. */
export function validateBookingTimes(date: string, start: string, end: string, now: Date = new Date()): string {
    if (!date) return 'Choose a booking date.'
    if (!isValidBookingDate(date)) {
        return 'Choose a valid booking date.'
    }
    if (!start || !end) return 'Choose both a start and an end time.'
    if (!isOnTimeSlot(start) || !isOnTimeSlot(end)) return 'Choose times in 15-minute increments (00, 15, 30 or 45).'
    if (end <= start) return 'The end time must be after the start time.'

    const startDate = new Date(`${date}T${start}`)
    const duration = toMinutes(end) - toMinutes(start)
    if (duration < MIN_BOOKING_MINUTES) return `A booking must last at least ${MIN_BOOKING_MINUTES} minutes.`
    if (duration > MAX_BOOKING_MINUTES) return `A booking cannot last longer than ${MAX_BOOKING_MINUTES / 60} hours. Choose an earlier end time or a later start time.`
    if (date > latestBookingDate(now)) return `You can book up to ${MAX_ADVANCE_DAYS} days in advance.`
    if (startDate.getTime() < now.getTime()) return 'The start time cannot be in the past. Choose a future date or time.'
    return ''
}
