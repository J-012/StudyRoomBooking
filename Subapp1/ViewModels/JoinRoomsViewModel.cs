using StudyRoomBooking.Models;

namespace StudyRoomBooking.ViewModels;

public class JoinRoomsViewModel
{
    public string? Search { get; set; }
    public int? BuildingId { get; set; }
    public string? CourseCode { get; set; }
    public DateOnly? Date { get; set; }
    public int? MinSeats { get; set; }
    public List<Building> Buildings { get; set; } = new();
    public List<Course> Courses { get; set; } = new();
    public List<Booking> Bookings { get; set; } = new();
}
