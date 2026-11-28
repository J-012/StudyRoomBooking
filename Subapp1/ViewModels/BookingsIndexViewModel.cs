using StudyRoomBooking.Models;

namespace StudyRoomBooking.ViewModels;

public class BookingsIndexViewModel
{
    public List<Booking> MyBookings { get; set; } = new();
}
