using Microsoft.EntityFrameworkCore;
using StudyRoomBooking.Api.DAL;
using StudyRoomBooking.Api.Models;

namespace StudyRoomBooking.Api.Repositories;

public class CourseRepository(StudyRoomBookingDbContext context) : ICourseRepository
{
    public Task<List<Course>> GetAllAsync() => context.Courses.AsNoTracking()
        .OrderBy(course => course.CourseCode).ToListAsync();

    public Task<Course?> GetByCodeAsync(string code) => context.Courses
        .FirstOrDefaultAsync(course => course.CourseCode == code);

    public async Task AddAsync(Course course)
    {
        context.Courses.Add(course);
        await context.SaveChangesAsync();
    }

    public async Task UpdateAsync(Course course)
    {
        context.Courses.Update(course);
        await context.SaveChangesAsync();
    }

    // Preserve historical as well as upcoming bookings.
    public Task<bool> HasBookingsAsync(string code) => context.StudySessionCourses
        .AnyAsync(link => link.CourseCode == code);

    public async Task DeleteAsync(Course course)
    {
        context.Courses.Remove(course);
        await context.SaveChangesAsync();
    }
}
