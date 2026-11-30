namespace StudyRoomBooking.Services;

// Shared booking rules for the MVC app.
public static class BookingRules
{
    public const int SlotMinutes = 15;
    public const int MinDurationMinutes = 15;
    public const int MaxDurationMinutes = 180;
    public const int MaxAdvanceDays = 14;
    public const int MaxActiveBookings = 3;
    public const int MaxCourses = 3;

    // Check the time range used for search, create, and edit.
    public static BookingValidationResult ValidateTimeWindow(DateTime start, DateTime end, DateTime now)
    {
        var result = new BookingValidationResult();

        // Start and end times must match the booking slots.
        var quarterHourTicks = TimeSpan.FromMinutes(SlotMinutes).Ticks;
        if (start.TimeOfDay.Ticks % quarterHourTicks != 0)
        {
            result.AddError("StartClock", "Choose a start time in 15-minute increments.");
        }

        if (end.TimeOfDay.Ticks % quarterHourTicks != 0)
        {
            result.AddError("EndClock", "Choose an end time in 15-minute increments.");
        }

        // Check the booking length before checking its date.
        if (end <= start)
        {
            result.AddError("EndClock", "The end time must be after the start time.");
        }
        else if ((end - start).TotalMinutes < MinDurationMinutes)
        {
            result.AddError("EndClock", "A booking must last at least 15 minutes.");
        }
        else if ((end - start).TotalMinutes > MaxDurationMinutes)
        {
            result.AddError("EndClock", "A booking cannot last longer than three hours. Choose an earlier end time or a later start time.");
        }

        // Reject bookings that have already started.
        if (start < now)
        {
            result.AddError("StartClock", "The start time cannot be in the past.");
        }

        // Limit how far ahead users can book.
        if (end.Date > now.Date.AddDays(MaxAdvanceDays))
        {
            result.AddError("StartDate", $"You can book up to {MaxAdvanceDays} days in advance.");
        }

        return result;
    }
}
