/** An optional seat filter must be a whole number within the supported room capacity. */
export function validateSeatFilter(value: string): string {
    if (value === '') return ''
    const seats = Number(value)
    return Number.isInteger(seats) && seats >= 1 && seats <= 100
        ? '' : 'Enter a whole number between 1 and 100 seats, or leave the field empty.'
}
