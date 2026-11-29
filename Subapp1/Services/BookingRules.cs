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
}
