namespace StudyRoomBooking.Api.Models;

// Join table for the many-to-many relationship between bookings and courses.
public class StudySessionCourse
{
    public int StudySessionId { get; set; }
    public StudySession? StudySession { get; set; }

    public string CourseCode { get; set; } = string.Empty;
    public Course? Course { get; set; }
}
