using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using StudyRoomBooking.Models;
using StudyRoomBooking.Repositories;
using StudyRoomBooking.ViewModels;
using Xunit;

namespace Subapp1.Tests;

public class JoinedRoomsRepositoryTests
{
    [Fact]
    public async Task FullSessionRemainsVisibleToItsParticipantForLeaving()
    {
        await using var connection = new SqliteConnection("Data Source=:memory:;Foreign Keys=False");
        await connection.OpenAsync();
        var options = new DbContextOptionsBuilder<StudyRoomDbContext>()
            .UseSqlite(connection).Options;
        await using var context = new StudyRoomDbContext(options);
        await context.Database.EnsureCreatedAsync();

        var room = await context.Rooms.FindAsync(1);
        Assert.NotNull(room);
        room.Capacity = 2;
        context.Buildings.Add(new Building { Id = 1, Name = "Main building" });
        context.Courses.Add(new Course { CourseCode = "TEST1000", Name = "Test course" });
        context.Users.AddRange(
            new User { UserId = "host", Name = "Host", PasswordHash = "unused" },
            new User { UserId = "guest", Name = "Guest", PasswordHash = "unused" });
        var participant = new Participant { UserId = "guest" };
        context.Participants.Add(participant);
        var booking = new Booking
        {
            UserId = "host",
            UserName = "Host",
            RoomId = room.Id,
            Topic = "Exam study",
            CourseCode = "TEST1000",
            BookingCourses = [new BookingCourse { CourseCode = "TEST1000" }],
            StartTime = DateTime.Now.AddDays(1),
            EndTime = DateTime.Now.AddDays(1).AddHours(1),
            IsPublic = true
        };
        context.Bookings.Add(booking);
        await context.SaveChangesAsync();
        context.BookingParticipants.Add(new BookingParticipant
        {
            BookingId = booking.BookingId,
            ParticipantId = participant.ParticipantId
        });
        await context.SaveChangesAsync();

        var repository = new BookingRepository(context);
        Assert.Empty(await repository.SearchPublicSessionsAsync(new JoinRoomsViewModel(), null));
        Assert.Single(await repository.SearchPublicSessionsAsync(new JoinRoomsViewModel(), "guest"));
        Assert.Single(await repository.SearchJoinedAsync("guest", new JoinedRoomsViewModel
        {
            Status = "upcoming",
            CourseCode = "TEST1000"
        }));
        Assert.Single(await repository.SearchJoinedAsync("guest", new JoinedRoomsViewModel
        {
            Search = "TEST course"
        }));
        Assert.Empty(await repository.SearchJoinedAsync("guest", new JoinedRoomsViewModel
        {
            Status = "completed"
        }));

        var rooms = await new RoomRepository(context).SearchWithBookingsAsync(
            "MAIN", null, null, booking.StartTime, booking.EndTime);
        Assert.Contains(rooms, matching => matching.Id == room.Id && matching.Bookings.Count == 1);
    }
}
