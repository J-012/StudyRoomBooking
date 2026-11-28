using Microsoft.EntityFrameworkCore;
using StudyRoomBooking.Models;

namespace StudyRoomBooking.Repositories;

public class CourseRepository : ICourseRepository
{
    private readonly StudyRoomDbContext _context;

    public CourseRepository(StudyRoomDbContext context)
    {
        _context = context;
    }

    public Task<List<Course>> GetAllAsync()
    {
        return _context.Courses
            .AsNoTracking()
            .OrderBy(c => c.CourseCode)
            .ToListAsync();
    }

    // The edit flow uses the tracked entity and saves its changes without reattaching it.
    public Task<Course?> GetByCourseCodeAsync(string courseCode)
    {
        return _context.Courses
            .FirstOrDefaultAsync(c => c.CourseCode == courseCode);
    }

    public Task<bool> CourseCodeExistsAsync(
        string courseCode)
    {
        return _context.Courses.AnyAsync(c => c.CourseCode == courseCode);
    }

    // Older bookings also retain a primary-course FK, so deletion checks both links.
    public async Task<bool> HasBookingsAsync(string courseCode)
    {
        return await _context.BookingCourses.AnyAsync(link => link.CourseCode == courseCode) ||
            await _context.Bookings.AnyAsync(booking => booking.CourseCode == courseCode);
    }

    public async Task AddAsync(Course course)
    {
        _context.Courses.Add(course);
        await _context.SaveChangesAsync();
    }

    public Task SaveChangesAsync() => _context.SaveChangesAsync();

    public async Task DeleteAsync(Course course)
    {
        _context.Courses.Remove(course);
        await _context.SaveChangesAsync();
    }
}
