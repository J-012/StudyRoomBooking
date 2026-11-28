using System.ComponentModel.DataAnnotations;

namespace StudyRoomBooking.Api.DTOs;

public record CourseDto(string CourseCode, string Name, string Description);

public class CreateCourseDto
{
    [Required, StringLength(20)]
    [RegularExpression(@"^[A-Za-z0-9_-]+$", ErrorMessage = "Course code must contain letters, numbers, hyphens or underscores.")]
    public string CourseCode { get; set; } = string.Empty;

    [Required, StringLength(100)]
    public string Name { get; set; } = string.Empty;

    [StringLength(500)]
    public string? Description { get; set; }
}

public class UpdateCourseDto
{
    // The identifier is supplied in the URL and cannot be changed.
    [Required, StringLength(100)]
    public string Name { get; set; } = string.Empty;

    [StringLength(500)]
    public string? Description { get; set; }
}
