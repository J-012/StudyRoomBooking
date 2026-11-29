import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import type { BookingForm } from '../../utils/bookingForm'
import type { Room } from '../../types/Room'
import type { Course } from '../../types/Course'
import { formatDay, formatLocalDate } from '../../utils/dateFormatting'
import { earliestStartTime, endTimeAfterStartChange, startsInPast, latestBookingDate } from '../../utils/bookingTime'
import CoursePicker from './CoursePicker'
import TimeSelect from '../TimeSelect'
import { hasValidCourseSelection } from '../../utils/bookingCourses'

interface BookingFormPanelProps {
    form: BookingForm
    isEditing: boolean
    /** Room and time were chosen in the room overview and cannot be changed here. */
    locked: boolean
    /** Where "Change" leads when the selection is locked. */
    changeHref: string
    roomsLoading: boolean
    timesValid: boolean
    selectedRoomId: number
    availabilityReady: boolean
    availabilityError: string
    refreshAvailability: () => void
    availableRooms: Room[]
    courses: Course[]
    coursesLoading: boolean
    coursesError: string
    refreshCourses: () => void
    saving: boolean
    formError: string
    updateField: <K extends keyof BookingForm>(key: K, value: BookingForm[K]) => void
    handleSubmit: (event: FormEvent<HTMLFormElement>) => void
    cancelEditing: () => void
}

interface LockedSelectionProps {
    form: BookingForm
    room: Room | undefined
    changeHref: string
    inPast: boolean
    roomsLoading: boolean
    availabilityReady: boolean
    availabilityError: string
    refreshAvailability: () => void
}

/** Read-only summary of the room and time chosen in the room overview. */
function LockedSelection({ form, room, changeHref, inPast, roomsLoading, availabilityReady,
    availabilityError, refreshAvailability }: LockedSelectionProps) {
    return (
        <div className="border rounded p-3 bg-light">
            <div className="d-flex justify-content-between align-items-start gap-3">
                <div>
                    <div className="small text-secondary mb-1">Your room</div>
                    <div className="fw-semibold">
                        {room ? room.roomNumber : roomsLoading ? 'Checking room…' : 'Selected room'}
                    </div>
                    {room && <div className="small text-secondary">{room.building}</div>}
                    <div className="small mt-2">
                        {formatDay(form.date)}, {form.start}–{form.end}
                    </div>
                </div>
                <Link to={changeHref} className="btn btn-sm btn-outline-secondary">
                    Change
                </Link>
            </div>

            {inPast ? (
                <div className="form-hint text-danger mt-2" role="alert">
                    This time has already passed. Press Change to choose a new time.
                </div>
            ) : availabilityError ? (
                <div className="form-hint text-danger mt-2" role="alert">
                    Availability could not be checked.{' '}
                    <button type="button" className="btn btn-sm btn-light" onClick={refreshAvailability}>Try again</button>
                </div>
            ) : availabilityReady && !room && (
                <div className="form-hint text-danger mt-2" role="alert">
                    This room is no longer available at this time. Choose another room or time.
                </div>
            )}
        </div>
    )
}

/** Presents the booking form; data loading and mutations remain in the page. */
export default function BookingFormPanel({ form, isEditing, locked, changeHref, roomsLoading, timesValid,
    selectedRoomId, availabilityReady, availabilityError, refreshAvailability, availableRooms, saving,
    courses, coursesLoading, coursesError, refreshCourses, formError, updateField, handleSubmit, cancelEditing }: BookingFormPanelProps) {

    /** Changing the start also moves the end if it would no longer be valid. */
    function changeStart(value: string) {
        updateField('start', value)
        updateField('end', endTimeAfterStartChange(value, form.end))
    }

    const lockedRoom = locked ? availableRooms.find(room => room.id === form.roomId) : undefined
    const inPast = startsInPast(form.date, form.start)
    const tooFarAhead = form.date > latestBookingDate()
    // Keep the chosen room at the top of the available room options.
    const orderedRooms = [...availableRooms].sort((a, b) =>
        Number(b.id === selectedRoomId) - Number(a.id === selectedRoomId))

    return (
        <aside
            className={`card booking-panel sticky-panel ${isEditing ? 'is-editing' : ''}`}
        >
            <div className="card-body p-4">
                <div className="d-flex justify-content-between align-items-center mb-3">
                    <h2 className="h5 fw-bold mb-0">
                        {isEditing ? 'Edit booking' : 'New booking'}
                    </h2>
                    <button
                        type="button"
                        className="btn btn-sm btn-link text-secondary text-decoration-none p-0"
                        disabled={saving}
                        onClick={cancelEditing}
                    >
                        Cancel
                    </button>
                </div>

                <form
                    onSubmit={handleSubmit}
                    className="d-flex flex-column gap-3"
                >
                    <fieldset disabled={saving} className="d-flex flex-column gap-3">
                        {locked ? (
                            <LockedSelection
                                form={form}
                                room={lockedRoom}
                                changeHref={changeHref}
                                inPast={inPast}
                                roomsLoading={roomsLoading}
                                availabilityReady={availabilityReady}
                                availabilityError={availabilityError}
                                refreshAvailability={refreshAvailability}
                            />
                        ) : (
                            <>
                                <div>
                                    <label className="form-label" htmlFor="date">
                                        Date
                                    </label>
                                    <input
                                        id="date"
                                        type="date"
                                        className="form-control"
                                        required
                                        min={formatLocalDate()}
                                        max={latestBookingDate()}
                                        value={form.date}
                                        onChange={(e) => updateField('date', e.target.value)}
                                    />
                                </div>

                                <div className="row g-2">
                                    <div className="col-6">
                                        <label className="form-label" htmlFor="start">
                                            Start
                                        </label>
                                        <TimeSelect
                                            id="start"
                                            required
                                            value={form.start}
                                            minTime={earliestStartTime(form.date)}
                                            onChange={changeStart}
                                        />
                                    </div>
                                    <div className="col-6">
                                        <label className="form-label" htmlFor="end">
                                            End
                                        </label>
                                        <TimeSelect
                                            id="end"
                                            required
                                            value={form.end}
                                            startTime={form.start}
                                            onChange={(value) => updateField('end', value)}
                                        />
                                    </div>
                                </div>

                                {form.start !== '' && form.end !== '' && form.end <= form.start ? (
                                    <div className="form-hint text-danger">
                                        The end time must be after the start time.
                                    </div>
                                ) : inPast && (
                                    <div className="form-hint text-danger">
                                        This time has already passed. Choose a later time.
                                    </div>
                                )}

                                <div>
                                    <span className="form-label d-block">
                                        Available rooms
                                        {availabilityReady && (
                                            <span className="text-secondary fw-normal">
                                                {' '}({availableRooms.length})
                                            </span>
                                        )}
                                    </span>

                                    {!timesValid ? (
                                        <div className="room-placeholder">
                                            Choose a date and time to see available rooms.
                                        </div>
                                    ) : roomsLoading ? (
                                        <div className="room-placeholder">
                                            Loading available rooms…
                                        </div>
                                    ) : availabilityError ? (
                                        <div className="room-placeholder" role="alert">
                                            Availability could not be checked.{' '}
                                            <button type="button" className="btn btn-sm btn-light" onClick={refreshAvailability}>Try again</button>
                                        </div>
                                    ) : availableRooms.length === 0 ? (
                                        <div className="room-placeholder">
                                            No rooms are available at this time.
                                            Try a different time.
                                        </div>
                                    ) : availableRooms.length > 8 ? (
                                        <select
                                            className="form-select"
                                            aria-label="Available rooms"
                                            value={selectedRoomId}
                                            onChange={event => updateField('roomId', Number(event.target.value))}
                                        >
                                            <option value={0}>Choose a room</option>
                                            {orderedRooms.map(room => (
                                                <option key={room.id} value={room.id}>
                                                    {room.roomNumber} – {room.building} ({room.capacity} seats)
                                                </option>
                                            ))}
                                        </select>
                                    ) : (
                                        <div
                                            className="room-options"
                                            role="radiogroup"
                                            aria-label="Available rooms"
                                        >
                                            {orderedRooms.map((room) => {
                                                const selected = selectedRoomId === room.id
                                                return (
                                                    <button
                                                        key={room.id}
                                                        type="button"
                                                        role="radio"
                                                        aria-checked={selected}
                                                        className={`room-option ${selected ? 'is-selected' : ''}`}
                                                        onClick={() => updateField('roomId', room.id)}
                                                    >
                                                        <span className="room-option-number">
                                                            {room.roomNumber}
                                                        </span>
                                                        <span className="room-option-building">
                                                            {room.building}
                                                        </span>
                                                    </button>
                                                )
                                            })}
                                        </div>
                                    )}
                                </div>
                            </>
                        )}

                        {tooFarAhead && <p className="form-hint text-danger mb-0" role="alert">You can book up to 14 days in advance.</p>}

                        <hr className="my-1" />

                        <CoursePicker
                            courses={courses}
                            value={form.courseCodes}
                            loading={coursesLoading}
                            error={coursesError}
                            onChange={codes => updateField('courseCodes', codes)}
                            onRetry={refreshCourses}
                        />

                        <div>
                            <label className="form-label" htmlFor="topic">
                                Topic
                            </label>
                            <input
                                id="topic"
                                className="form-control"
                                placeholder="What will you work on?"
                                required
                                maxLength={200}
                                value={form.topic}
                                onChange={(e) => updateField('topic', e.target.value)}
                            />
                        </div>

                        <fieldset>
                            <legend className="form-label fs-6 mb-2">Who can join?</legend>
                            <div className="btn-group w-100" role="group" aria-label="Visibility">
                                <input
                                    type="radio"
                                    className="btn-check"
                                    name="visibility"
                                    id="visibility-public"
                                    checked={!form.isPrivate}
                                    onChange={() => updateField('isPrivate', false)}
                                />
                                <label className="btn btn-outline-primary" htmlFor="visibility-public">
                                    Public
                                </label>

                                <input
                                    type="radio"
                                    className="btn-check"
                                    name="visibility"
                                    id="visibility-private"
                                    checked={form.isPrivate}
                                    onChange={() => updateField('isPrivate', true)}
                                />
                                <label className="btn btn-outline-primary" htmlFor="visibility-private">
                                    Private
                                </label>
                            </div>
                            <p className="form-hint text-secondary mt-2 mb-0">
                                {form.isPrivate
                                    ? 'Only you. The session is hidden from Open sessions and nobody else can join.'
                                    : 'Anyone can find this session under Open sessions and join while there are free seats.'}
                            </p>
                        </fieldset>

                        {formError && (
                            <div className="form-error" role="alert">{formError}</div>
                        )}

                        <button
                            type="submit"
                            className="btn btn-primary w-100 py-2"
                            disabled={saving || inPast || tooFarAhead || roomsLoading || !availabilityReady || selectedRoomId <= 0 || !timesValid || coursesLoading || !!coursesError || !hasValidCourseSelection(form.courseCodes, courses)}
                        >
                            {saving
                                ? 'Saving…'
                                : isEditing
                                    ? 'Save changes'
                                    : 'Book room'}
                        </button>

                    </fieldset>
                </form>
            </div>
        </aside>
    )
}
