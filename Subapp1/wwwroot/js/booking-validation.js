// Immediate feedback for editable MVC booking times. The server always revalidates on submit.
document.querySelectorAll('[data-booking-time-fields]').forEach(fields => {
    const form = fields.closest('form');
    const date = fields.querySelector('[name="StartDate"]');
    const start = fields.querySelector('[name="StartClock"]');
    const end = fields.querySelector('[name="EndClock"]');
    const feedback = fields.querySelector('[data-booking-time-error]');
    const minDuration = Number(fields.dataset.minDuration);
    const maxDuration = Number(fields.dataset.maxDuration);
    const maxAdvance = Number(fields.dataset.maxAdvance);
    const slotMinutes = Number(fields.dataset.slotMinutes);

    function validate() {
        if (!date.value || !start.value || !end.value) return 'Choose a date, start time and end time.';
        const toMinutes = value => {
            const [hours, minutes] = value.split(':').map(Number);
            return hours * 60 + minutes;
        };
        const startMinutes = toMinutes(start.value);
        const endMinutes = toMinutes(end.value);
        if (startMinutes % slotMinutes || endMinutes % slotMinutes) return `Choose times in ${slotMinutes}-minute increments.`;
        if (endMinutes <= startMinutes) return 'The end time must be after the start time.';
        const duration = endMinutes - startMinutes;
        if (duration < minDuration) return `A booking must last at least ${minDuration} minutes.`;
        if (duration > maxDuration) return `A booking cannot last longer than ${maxDuration / 60} hours. Choose an earlier end time or a later start time.`;
        const now = new Date();
        const latest = new Date(now);
        latest.setDate(latest.getDate() + maxAdvance);
        latest.setHours(23, 59, 59, 999);
        const selected = new Date(`${date.value}T${start.value}`);
        if (Number.isNaN(selected.getTime())) return 'Choose a valid date and time.';
        if (selected > latest) return `You can book up to ${maxAdvance} days in advance.`;
        if (selected < now) return 'The start time cannot be in the past. Choose a future date or time.';
        return '';
    }

    function render() {
        const message = validate();
        feedback.textContent = message;
        feedback.classList.toggle('text-danger', Boolean(message));
        [date, start, end].forEach(input => input.setAttribute('aria-invalid', String(Boolean(message))));
        return message;
    }
    [date, start, end].forEach(input => {
        input.addEventListener('input', render);
        input.addEventListener('change', render);
    });
    form.addEventListener('submit', event => {
        if (render()) {
            event.preventDefault();
            feedback.scrollIntoView({ block: 'nearest' });
        }
    });
    render();
});
