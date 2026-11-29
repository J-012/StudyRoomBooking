namespace StudyRoomBooking.Api.Services;

/// <summary>Shared time-window policy for room availability, booking creation and editing.</summary>
public static class BookingTimeRules
{
    private const int SlotMinutes = 15;
    private const int MinDurationMinutes = 15;
    private const int MaxDurationMinutes = 180;
    private const int MaxAdvanceDays = 14;

    public static void Validate(DateTime startTime, DateTime endTime, DateTime now)
    {
        if (endTime <= startTime)
        {
            throw new ArgumentException("The end time must be after the start time.");
        }

        if (startTime.Date != endTime.Date)
        {
            throw new ArgumentException("The start and end times must be on the same date.");
        }

        TimeSpan quarterHour = TimeSpan.FromMinutes(SlotMinutes);
        if (startTime.TimeOfDay.Ticks % quarterHour.Ticks != 0 ||
            endTime.TimeOfDay.Ticks % quarterHour.Ticks != 0)
        {
            throw new ArgumentException("Times must be in 15-minute steps.");
        }

        if (endTime.Date > now.Date.AddDays(MaxAdvanceDays))
        {
            throw new ArgumentException($"You can book up to {MaxAdvanceDays} days in advance.");
        }

        double duration = (endTime - startTime).TotalMinutes;

        if (duration < MinDurationMinutes)
        {
            throw new ArgumentException($"A booking must last at least {MinDurationMinutes} minutes.");
        }

        if (duration > MaxDurationMinutes)
        {
            throw new ArgumentException("A booking cannot last longer than three hours. Choose an earlier end time or a later start time.");
        }

        if (startTime < now)
        {
            throw new ArgumentException("The start time cannot be in the past.");
        }
    }
}
