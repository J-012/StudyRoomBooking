using System.ComponentModel.DataAnnotations;

namespace StudyRoomBooking.Models;

public class BookingFormViewModel
{
    public int BookingId { get; set; }

    [MinLength(1, ErrorMessage = "Select at least one course.")]
    public List<string> CourseCodes { get; set; } = new();

    public List<Course> Courses { get; set; } = new();

    [Required]
    [StringLength(200)]
    public string Topic { get; set; } = string.Empty;

    [Required]
    public int RoomId { get; set; }

    // Used by the edit form and the create confirmation summary.
    public List<Room> Rooms { get; set; } = new();

    public Room? SelectedRoom { get; set; }

    public DateOnly StartDate { get; set; } = DateOnly.FromDateTime(DateTime.Now);

    public TimeOnly StartClock { get; set; } = TimeOnly.FromDateTime(DateTime.Now);

    public TimeOnly EndClock { get; set; } = TimeOnly.FromDateTime(DateTime.Now.AddHours(1));

    public bool IsPublic { get; set; } = true;
}
