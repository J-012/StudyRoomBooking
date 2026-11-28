using StudyRoomBooking.Api.Models;

namespace StudyRoomBooking.Api.Repositories;

public interface ICourseRepository
{
    Task<List<Course>> GetAllAsync();
    Task<Course?> GetByCodeAsync(string code);
    Task AddAsync(Course course);
    Task UpdateAsync(Course course);
    Task<bool> HasBookingsAsync(string code);
    Task DeleteAsync(Course course);
}
