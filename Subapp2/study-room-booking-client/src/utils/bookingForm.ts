import { getDefaultBookingWindow, hasOrderedBookingTimes } from './bookingTime'

/** Local form fields; date and time are combined when sending the API request. */
export interface BookingForm {
    courseCodes: string[]
    topic: string
    isPrivate: boolean
    roomId: number
    date: string // YYYY-MM-DD
    start: string // HH:mm
    end: string // HH:mm
}

export interface TimeWindow {
    date: string
    start: string
    end: string
}

/** Initializes a new booking with the next available default time window. */
export function createEmptyForm(): BookingForm {
    const defaultWindow = getDefaultBookingWindow()

    return {
        courseCodes: [],
        topic: '',
        isPrivate: false,
        roomId: 0,
        date: defaultWindow.date,
        start: defaultWindow.start,
        end: defaultWindow.end,
    }
}
/** Reads a complete, valid time window from the room overview URL. */
export function readTimeWindow(params: URLSearchParams): TimeWindow | null {
    const date = params.get('date')
    const start = params.get('start')
    const end = params.get('end')

    if (date && start && end && hasOrderedBookingTimes(date, start, end)) {
        return { date, start, end }
    }

    return null
}

function readRoomId(params: URLSearchParams): number {
    const roomId = Number(params.get('roomId'))
    return Number.isInteger(roomId) && roomId > 0 ? roomId : 0
}

/** Reads room and time selections from the room overview URL. */
export function createFormFromParams(params: URLSearchParams): BookingForm {
    const form = createEmptyForm()
    const timeWindow = readTimeWindow(params)

    if (timeWindow) Object.assign(form, timeWindow)
    form.roomId = readRoomId(params)

    return form
}

/** True when both a valid room and time window were selected in the room overview. */
export function hasLockedSelection(params: URLSearchParams): boolean {
    return readRoomId(params) > 0 && readTimeWindow(params) !== null
}

/** Returns to the room overview while preserving the chosen time window. */
export function roomOverviewHref({ date, start, end }: TimeWindow): string {
    return `/room-overview?${new URLSearchParams({ date, start, end })}`
}
