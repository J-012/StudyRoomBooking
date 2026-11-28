using System.Security.Cryptography;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace StudyRoomBooking.Models;

// Gives a fresh development database a few sessions that students can actually join.
// Real bookings and user accounts are never changed.
public static class DemoBookingSeeder
{
    private const string HostId = "studyroom-demo-host";

    public static async Task SeedAsync(StudyRoomDbContext context)
    {
        var now = DateTime.Now;
        if (await context.Bookings.AnyAsync(booking =>
                booking.IsPublic && booking.StartTime > now &&
                booking.Room != null && booking.Room.Capacity > booking.Participants.Count + 1))
            return;

        var rooms = await context.Rooms.Where(room => room.Capacity >= 2)
            .OrderBy(room => room.Id).Take(3).ToListAsync();
        var courses = await context.Courses.OrderBy(course => course.CourseCode)
            .Take(3).ToListAsync();
        if (rooms.Count == 0 || courses.Count == 0) return;

        var host = await context.Users.FindAsync(HostId);
        if (host is null)
        {
            host = new User
            {
                UserId = HostId,
                Name = "Demo study group",
                Email = "demo-host@example.invalid",
                Role = UserRole.Student
            };
            // No known demo password is published or stored in source control.
            host.PasswordHash = new PasswordHasher<User>().HashPassword(
                host, Convert.ToHexString(RandomNumberGenerator.GetBytes(32)));
            context.Users.Add(host);
        }

        string[] topics = ["Exam preparation", "Study together", "Course review"];
        for (var index = 0; index < rooms.Count; index++)
        {
            var room = rooms[index];
            var start = DateTime.Today.AddDays(index + 1).AddHours(10 + index * 2);
            var end = start.AddHours(1);
            if (await context.Bookings.AnyAsync(booking => booking.RoomId == room.Id &&
                    booking.StartTime < end && booking.EndTime > start))
                continue;

            var course = courses[index % courses.Count];
            context.Bookings.Add(new Booking
            {
                UserId = HostId,
                UserName = host.Name,
                RoomId = room.Id,
                StartTime = start,
                EndTime = end,
                Topic = $"Demo: {topics[index]}",
                IsPublic = true,
                CourseCode = course.CourseCode,
                BookingCourses = [new BookingCourse { CourseCode = course.CourseCode }]
            });
        }

        await context.SaveChangesAsync();
    }
}
