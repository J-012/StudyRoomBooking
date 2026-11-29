namespace StudyRoomBooking.Services;

/// <summary>Booking policy used by the MVC service and its views.</summary>
public static class BookingRules
{
    public const int SlotMinutes = 15;
    public const int MinDurationMinutes = 15;
    public const int MaxDurationMinutes = 180;
    public const int MaxAdvanceDays = 14;
    public const int MaxActiveBookings = 3;
    public const int MaxCourses = 3;

    /// <summary>Validates a time window consistently for search, create and edit.</summary>
    public static BookingValidationResult ValidateTimeWindow(DateTime start, DateTime end, DateTime now)
    {
        var result = new BookingValidationResult();

        var quarterHourTicks = TimeSpan.FromMinutes(SlotMinutes).Ticks;
        if (start.TimeOfDay.Ticks % quarterHourTicks != 0)
        {
            result.AddError("StartClock", "Choose a start time in 15-minute increments.");
        }

        if (end.TimeOfDay.Ticks % quarterHourTicks != 0)
        {
            result.AddError("EndClock", "Choose an end time in 15-minute increments.");
        }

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

        if (start < now)
        {
            result.AddError("StartClock", "The start time cannot be in the past.");
        }

        if (end.Date > now.Date.AddDays(MaxAdvanceDays))
        {
            result.AddError("StartDate", $"You can book up to {MaxAdvanceDays} days in advance.");
        }

        return result;
    }
}
