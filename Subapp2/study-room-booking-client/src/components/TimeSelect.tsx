interface TimeSelectProps {
    id: string
    value: string
    onChange: (value: string) => void
    required?: boolean
    placeholder?: string
    invalid?: boolean
    describedBy?: string
}

const quarterHourOptions = Array.from({ length: 96 }, (_, index) => {
    const minutes = index * 15
    const hoursText = String(Math.floor(minutes / 60)).padStart(2, '0')
    const minutesText = String(minutes % 60).padStart(2, '0')
    return `${hoursText}:${minutesText}`
})

/** Allows choosing a time only from 15-minute increments. */
export default function TimeSelect({ id, value, onChange, required = false, placeholder, invalid = false, describedBy }: TimeSelectProps) {
    return (
        <select id={id} className="form-select" value={value} required={required} aria-invalid={invalid} aria-describedby={describedBy}
            onChange={event => onChange(event.target.value)}>
            {(placeholder || !value) && <option value="">{placeholder ?? 'Choose a time'}</option>}
            {value && !quarterHourOptions.includes(value) && <option value={value} disabled>Invalid time: {value}</option>}
            {quarterHourOptions.map(time => <option key={time} value={time}>{time}</option>)}
        </select>
    )
}
