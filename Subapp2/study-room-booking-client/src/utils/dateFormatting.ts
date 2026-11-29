/** Formats a date as YYYY-MM-DD in local time for HTML date inputs. */
export function formatLocalDate(date: Date = new Date()): string {
    const year = String(date.getFullYear()).padStart(4, '0')
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')

    return `${year}-${month}-${day}`
}

/** Formats an API date-time as an English 24-hour clock time. */
export function formatTime(iso: string): string {
    return new Date(iso).toLocaleTimeString('en-GB', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
    })
}

/** Returns the English weekday of an API date-time. */
export function formatWeekday(iso: string): string {
    return new Date(iso).toLocaleDateString('en-GB', { weekday: 'long' })
}

/** Formats a date or date-time as an English weekday, day and month. */
export function formatDay(value: string): string {
    // Date-only strings must be interpreted as local time, not UTC midnight.
    const date = new Date(value.length === 10 ? `${value}T00:00` : value)

    return date.toLocaleDateString('en-GB', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
    })
}

/** Returns an abbreviated month without the trailing period for date cards. */
export function formatShortMonth(date: Date): string {
    return date.toLocaleDateString('en-GB', { month: 'short' }).replace('.', '')
}
