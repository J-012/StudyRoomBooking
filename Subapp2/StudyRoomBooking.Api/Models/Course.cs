using System.ComponentModel.DataAnnotations;

namespace StudyRoomBooking.Api.Models;

/// <summary>A course that students can associate with their study sessions.</summary>
public class Course
{
    [Key, Required, StringLength(20)]
    public string CourseCode { get; set; } = string.Empty;

    [Required, StringLength(100)]
    public string Name { get; set; } = string.Empty;

    [StringLength(500)]
    public string Description { get; set; } = string.Empty;

    public List<StudySession> Sessions { get; set; } = new();
}
