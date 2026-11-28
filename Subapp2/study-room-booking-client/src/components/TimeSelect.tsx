import { useEffect, useRef, useState } from 'react'
import { MAX_BOOKING_MINUTES, MIN_BOOKING_MINUTES, isOnTimeSlot, toMinutes } from '../utils/bookingTime'
import './TimeSelect.css'

interface TimeSelectProps {
    id: string
    value: string
    onChange: (value: string) => void
    /**
     * Set on the end-time field: only times 15 minutes to 3 hours after
     * this start time can be chosen.
     */
    startTime?: string
    /** Times at or before this one (HH:mm) cannot be chosen, e.g. the current time today. */
    minTime?: string
    required?: boolean
}

const HOURS = Array.from({ length: 24 }, (_, hour) => String(hour).padStart(2, '0'))
const MINUTES = ['00', '15', '30', '45']

/** Clock icon shown in the field. */
function ClockIcon() {
    return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7v5l3 2" />
        </svg>
    )
}

/**
 * A time picker with an hour column and a minute column (00, 15, 30, 45),
 * so only 15-minute steps can be chosen.
 */
export default function TimeSelect({ id, value, onChange, startTime, minTime }: TimeSelectProps) {
    const [open, setOpen] = useState(false)
    const rootRef = useRef<HTMLDivElement>(null)
    const hourListRef = useRef<HTMLDivElement>(null)

    const start = startTime && isOnTimeSlot(startTime) ? toMinutes(startTime) : null
    const selectedHour = value ? value.slice(0, 2) : null
    const selectedMinute = value ? value.slice(3, 5) : null

    /** Past times are blocked, and end times must give a booking length the server accepts. */
    function isDisabled(time: string): boolean {
        if (minTime && time <= minTime) return true
        if (start === null) return false
        const duration = toMinutes(time) - start
        return duration < MIN_BOOKING_MINUTES || duration > MAX_BOOKING_MINUTES
    }

    const hourDisabled = (hour: string) => MINUTES.every(minute => isDisabled(`${hour}:${minute}`))
    const firstOpenHour = HOURS.find(hour => !hourDisabled(hour)) ?? '00'

    // Close when clicking outside the picker or pressing Escape.
    useEffect(() => {
        if (!open) return

        function handleMouseDown(event: MouseEvent) {
            if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
        }
        function handleKeyDown(event: KeyboardEvent) {
            if (event.key === 'Escape') setOpen(false)
        }

        document.addEventListener('mousedown', handleMouseDown)
        document.addEventListener('keydown', handleKeyDown)
        return () => {
            document.removeEventListener('mousedown', handleMouseDown)
            document.removeEventListener('keydown', handleKeyDown)
        }
    }, [open])

    // When opening, scroll the hour column so the selected (or first usable) hour is visible.
    useEffect(() => {
        if (!open || !hourListRef.current) return
        const list = hourListRef.current
        const target = list.querySelector<HTMLElement>('[aria-selected="true"]')
            ?? list.querySelector<HTMLElement>('button:not(:disabled)')
        if (target) list.scrollTop = target.offsetTop - list.clientHeight / 2 + target.clientHeight / 2
    }, [open])

    /** Picking an hour keeps the minute if it is still valid, otherwise picks the first valid one. */
    function pickHour(hour: string) {
        const preferred = selectedMinute && MINUTES.includes(selectedMinute) ? selectedMinute : '00'
        const minute = [preferred, ...MINUTES].find(m => !isDisabled(`${hour}:${m}`))
        if (minute) onChange(`${hour}:${minute}`)
    }

    /** Picking a minute completes the time and closes the picker. */
    function pickMinute(minute: string) {
        onChange(`${selectedHour ?? firstOpenHour}:${minute}`)
        setOpen(false)
    }

    return (
        <div className="time-select" ref={rootRef}>
            <button
                id={id}
                type="button"
                className="form-control time-select-field"
                aria-haspopup="listbox"
                aria-expanded={open}
                onClick={() => setOpen(current => !current)}
            >
                <span className={value ? '' : 'text-secondary'}>{value || '--:--'}</span>
                <ClockIcon />
            </button>

            {open && (
                <div className="time-select-menu">
                    <div className="time-select-column" ref={hourListRef} role="listbox" aria-label="Hour">
                        {HOURS.map(hour => (
                            <button
                                key={hour}
                                type="button"
                                role="option"
                                aria-selected={hour === selectedHour}
                                className={`time-select-option ${hour === selectedHour ? 'is-selected' : ''}`}
                                disabled={hourDisabled(hour)}
                                onClick={() => pickHour(hour)}
                            >
                                {hour}
                            </button>
                        ))}
                    </div>

                    <div className="time-select-column" role="listbox" aria-label="Minute">
                        {MINUTES.map(minute => (
                            <button
                                key={minute}
                                type="button"
                                role="option"
                                aria-selected={minute === selectedMinute}
                                className={`time-select-option ${minute === selectedMinute ? 'is-selected' : ''}`}
                                disabled={isDisabled(`${selectedHour ?? firstOpenHour}:${minute}`)}
                                onClick={() => pickMinute(minute)}
                            >
                                {minute}
                            </button>
                        ))}
                    </div>
                </div>
            )}
        </div>
    )
}
