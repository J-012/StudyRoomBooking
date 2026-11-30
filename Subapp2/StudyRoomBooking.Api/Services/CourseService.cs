using System.Text.RegularExpressions;
using Microsoft.EntityFrameworkCore;
using StudyRoomBooking.Api.DTOs;
using StudyRoomBooking.Api.Models;
using StudyRoomBooking.Api.Repositories;

namespace StudyRoomBooking.Api.Services;

public class CourseService(ICourseRepository repository) : ICourseService
{
    public async Task<List<CourseDto>> GetAllAsync() =>
        (await repository.GetAllAsync()).Select(ToDto).ToList();

    public async Task<CourseDto?> GetByCodeAsync(string code)
    {
        var course = await repository.GetByCodeAsync(Normalize(code));
        return course == null ? null : ToDto(course);
    }

    // Course codes are stable, case-insensitive identifiers.
    public async Task<CourseDto> CreateAsync(CreateCourseDto request)
    {
        string code = Normalize(request.CourseCode);
        if (!Regex.IsMatch(code, @"^[A-Z0-9_-]{1,20}$"))
            throw new ArgumentException("Enter a valid course code (1–20 characters).");

        ValidateDetails(request.Name, request.Description);
        if (await repository.GetByCodeAsync(code) != null)
            throw new ArgumentException("A course with this code already exists.");

        var course = new Course
        {
            CourseCode = code,
            Name = request.Name.Trim(),
            Description = request.Description?.Trim() ?? string.Empty
        };
        try
        {
            await repository.AddAsync(course);
        }
        catch (DbUpdateException exception) when (exception.InnerException is Microsoft.Data.Sqlite.SqliteException { SqliteExtendedErrorCode: 1555 or 2067 })
        {
            throw new ArgumentException("A course with this code already exists.");
        }
        return ToDto(course);
    }

    // Updates the name and description of an existing course.
    public async Task<bool> UpdateAsync(string code, UpdateCourseDto request)
    {
        var course = await repository.GetByCodeAsync(Normalize(code));
        if (course == null) return false;
        ValidateDetails(request.Name, request.Description);
        course.Name = request.Name.Trim();
        course.Description = request.Description?.Trim() ?? string.Empty;
        await repository.UpdateAsync(course);
        return true;
    }

    public async Task<bool> DeleteAsync(string code)
    {
        var course = await repository.GetByCodeAsync(Normalize(code));
        if (course == null) return false;
        if (await repository.HasBookingsAsync(course.CourseCode))
            throw new ArgumentException("Cannot delete a course with existing bookings.");
        try
        {
            await repository.DeleteAsync(course);
        }
        catch (DbUpdateException exception) when (exception.InnerException is Microsoft.Data.Sqlite.SqliteException { SqliteExtendedErrorCode: 787 or 1811 })
        {
            throw new ArgumentException("Cannot delete a course with existing bookings.");
        }
        return true;
    }

    private static void ValidateDetails(string name, string? description)
    {
        if (string.IsNullOrWhiteSpace(name) || name.Trim().Length > 100)
            throw new ArgumentException("Course name must contain 1–100 characters.");
        if ((description?.Trim().Length ?? 0) > 500)
            throw new ArgumentException("Description cannot exceed 500 characters.");
    }

    private static string Normalize(string code) => code.Trim().ToUpperInvariant();
    private static CourseDto ToDto(Course course) => new(course.CourseCode, course.Name, course.Description);
}
