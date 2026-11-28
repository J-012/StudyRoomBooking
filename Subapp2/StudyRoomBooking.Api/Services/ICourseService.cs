using StudyRoomBooking.Api.DTOs;

namespace StudyRoomBooking.Api.Services;

public interface ICourseService
{
    Task<List<CourseDto>> GetAllAsync();
    Task<CourseDto?> GetByCodeAsync(string code);
    Task<CourseDto> CreateAsync(CreateCourseDto request);
    Task<bool> UpdateAsync(string code, UpdateCourseDto request);
    Task<bool> DeleteAsync(string code);
}
