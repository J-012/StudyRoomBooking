import type { FormEvent } from 'react'
import type { BookingForm } from '../../utils/bookingForm'
import type { Room } from '../../types/Room'
import type { Course } from '../../types/Course'
import { formatDay, formatLocalDate } from '../../utils/dateFormatting'
import { Link } from 'react-router-dom'
import CoursePicker from './CoursePicker'
import TimeSelect from '../TimeSelect'
import { hasValidCourseSelection } from '../../utils/bookingCourses'
import { latestBookingDate } from '../../utils/bookingTime'
import ValidationMessage from '../ValidationMessage'

interface BookingFormPanelProps {
    form: BookingForm
    isEditing: boolean
    locked: boolean
    roomLabel: string | null
    changeHref: string
    roomsLoading: boolean
    timeError: string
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

// Presents the booking form; data loading and mutations remain in the page.
export default function BookingFormPanel({ form, isEditing, roomsLoading, timeError,
    locked, roomLabel, changeHref,
    selectedRoomId, availabilityReady, availabilityError, refreshAvailability, availableRooms, saving,
    courses, coursesLoading, coursesError, refreshCourses, formError, updateField, handleSubmit, cancelEditing }: BookingFormPanelProps) {
    const roomLocked = locked || isEditing
    const lockedRoom = roomLocked ? availableRooms.find(room => room.id === form.roomId) : undefined
    // Explain every condition that prevents submission. Missing course/topic input can be corrected after submitting.
    const blockingReason = timeError
        || (roomsLoading ? 'Wait until room availability has been checked.' : '')
        || (availabilityError ? 'Room availability could not be checked. Try again.' : '')
        || (!availabilityReady ? 'Room availability has not been confirmed.' : '')
        || (selectedRoomId <= 0 ? (form.roomId > 0 ? 'The selected room is unavailable. Change the room or time.' : 'Select an available room before booking.') : '')
        || (coursesLoading ? 'Wait until courses have loaded.' : '')
        || (coursesError ? 'Courses could not be loaded. Try again.' : '')
        || (courses.length === 0 ? 'No courses are registered. Contact an administrator.' : '')
    // Sorts the selected room to the top of the list, then by room number.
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
                    noValidate
                    className="d-flex flex-column gap-3"
                >
                    <fieldset disabled={saving} className="d-flex flex-column gap-3">
                        {locked ? (
                            // room and time are locked, so a summary is shown instead of inputs
                            <div className="border rounded p-3 bg-light">
                                <div className="d-flex justify-content-between align-items-start gap-3">
                                    <div>
                                        <div className="small text-secondary mb-1">Selected room</div>
                                        <div className="fw-semibold">
                                            {roomLabel || (lockedRoom ? lockedRoom.roomNumber : roomsLoading ? 'Checking room…' : 'Room selected')}
                                        </div>
                                        {!roomLabel && lockedRoom && <div className="small text-secondary">{lockedRoom.building}</div>}
                                        <div className="small mt-2">{formatDay(form.date)}, {form.start}–{form.end}</div>
                                    </div>
                                    <Link className="btn btn-sm btn-outline-secondary" to={changeHref}>Change</Link>
                                </div>
                                {availabilityError ? (
                                    <div className="form-hint text-danger mt-2" role="alert">
                                        Could not check availability.{' '}
                                        <button type="button" className="btn btn-sm btn-light" onClick={refreshAvailability}>Try again</button>
                                    </div>
                                ) : availabilityReady && !lockedRoom ? (
                                    <div className="form-hint text-danger mt-2" role="alert">The room is no longer available at this time.</div>
                                ) : null}
                                <ValidationMessage id="booking-time-error" message={timeError} className="form-hint text-danger mt-2" />
                            </div>
                        ) : (
                            // room and time are editable, so inputs are shown
                            <>
                                <div>
                                    <label className="form-label" htmlFor="date">Date</label>
                                    <input
                                        id="date"
                                        type="date"
                                        className="form-control"
                                        required
                                        min={isEditing ? undefined : formatLocalDate()}
                                        max={latestBookingDate()}
                                        value={form.date}
                                        aria-invalid={!!timeError} aria-describedby="booking-time-error"
                                        onChange={event => updateField('date', event.target.value)}
                                    />
                                </div>

                                <div className="row g-2">
                                    <div className="col-6">
                                        <label className="form-label" htmlFor="start">Start</label>
                                        <TimeSelect
                                            id="start"
                                            value={form.start}
                                            required
                                            placeholder="Choose a time"
                                            invalid={!!timeError} describedBy="booking-time-error"
                                            onChange={value => updateField('start', value)}
                                        />
                                    </div>
                                    <div className="col-6">
                                        <label className="form-label" htmlFor="end">End</label>
                                        <TimeSelect
                                            id="end"
                                            value={form.end}
                                            required
                                            placeholder="Choose a time"
                                            invalid={!!timeError} describedBy="booking-time-error"
                                            onChange={value => updateField('end', value)}
                                        />
                                    </div>
                                </div>

                                <ValidationMessage id="booking-time-error" message={timeError} />
                            </>
                        )}

                        {!locked && (
                            <div>
                                {roomLocked ? (
                                    // room is locked, so a summary is displayed
                                    <div className="border rounded p-3 bg-light">
                                        <div className="small text-secondary mb-1">Selected room</div>
                                        <div className="fw-semibold">
                                            {roomLabel || (lockedRoom ? `${lockedRoom.roomNumber} · ${lockedRoom.building}` : `Room ${form.roomId}`)}
                                        </div>
                                        <p className="small text-secondary mb-0 mt-2">The room cannot be changed when editing. Create a new booking to choose a different room.</p>
                                        {availabilityReady && !lockedRoom && (
                                            <div className="form-hint text-danger mt-2" role="alert">
                                                This room is unavailable at the selected time. Change the time or create a new booking.
                                            </div>
                                        )}
                                    </div>
                                ) : (
                                    //User picks on of the available rooms. 
                                    <>
                                        <span className="form-label d-block">
                                            Available rooms
                                            {availabilityReady && (
                                                <span className="text-secondary fw-normal">{' '}({availableRooms.length})</span>
                                            )}
                                        </span>
                                        {timeError ? (
                                    <div className="room-placeholder">Correct the date or time above to see available rooms.</div>
                                ) : roomsLoading ? (
                                    <div className="room-placeholder">Loading available rooms…</div>
                                ) : availabilityError ? (
                                    <div className="room-placeholder" role="alert">
                                        Could not check availability.{' '}
                                        <button type="button" className="btn btn-sm btn-light" onClick={refreshAvailability}>Try again</button>
                                    </div>
                                ) : availableRooms.length === 0 ? (
                                    <div className="room-placeholder">No rooms are available at this time. Try a different time.</div>
                                ) : availableRooms.length > 8 ? (
                                    <select
                                        className="form-select"
                                        aria-label="Available rooms"
                                        value={selectedRoomId}
                                        onChange={event => updateField('roomId', Number(event.target.value))}
                                    >
                                        <option value={0}>Select a room</option>
                                        {orderedRooms.map(room => (
                                            <option key={room.id} value={room.id}>
                                                {room.roomNumber} – {room.building} ({room.capacity} seats)
                                            </option>
                                        ))}
                                    </select>
                                ) : (
                                    <div className="room-options" role="radiogroup" aria-label="Available rooms">
                                        {orderedRooms.map(room => {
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
                                                    <span className="room-option-number">{room.roomNumber}</span>
                                                    <span className="room-option-building">{room.building}</span>
                                                </button>
                                            )
                                        })}
                                    </div>
                                )}
                                    </>
                                )}
                            </div>
                        )}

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
                                onChange={(e) =>
                                    updateField('topic', e.target.value)
                                }
                            />
                        </div>

                        <div>
                            <span className="form-label d-block">Visibility</span>
                            <div className="btn-group" role="group" aria-label="Study session visibility">
                                <input type="radio" className="btn-check" name="visibility" id="visibility-public"
                                    checked={!form.isPrivate} onChange={() => updateField('isPrivate', false)} />
                                <label className="btn btn-outline-primary" htmlFor="visibility-public">Public</label>
                                <input type="radio" className="btn-check" name="visibility" id="visibility-private"
                                    checked={form.isPrivate} onChange={() => updateField('isPrivate', true)} />
                                <label className="btn btn-outline-primary" htmlFor="visibility-private">Private</label>
                            </div>
                            <p className="form-hint text-secondary mt-2 mb-0">
                                {!form.isPrivate
                                    ? 'Others can find and join the study session.'
                                    : 'The session is hidden from public sessions, and others cannot join.'}
                            </p>
                        </div>

                        {formError && <div className="form-error" role="alert">{formError}</div>}
                        <ValidationMessage id="booking-block-reason" message={blockingReason} />
                        {!blockingReason && !hasValidCourseSelection(form.courseCodes, courses) && (
                            <p className="form-hint text-secondary mb-0">Choose between one and three courses before saving.</p>
                        )}

                        <button
                            type="submit"
                            className="btn btn-primary w-100 py-2"
                            disabled={saving || !!blockingReason}
                            aria-describedby="booking-block-reason"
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
