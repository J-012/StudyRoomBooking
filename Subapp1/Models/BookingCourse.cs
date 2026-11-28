using System.ComponentModel.DataAnnotations;

namespace StudyRoomBooking.Models;

public class BookingCourse
{
    public int BookingId { get; set; }
    public Booking Booking { get; set; } = null!;

    [StringLength(20)]
    public string CourseCode { get; set; } = string.Empty;
    public Course Course { get; set; } = null!;
}
