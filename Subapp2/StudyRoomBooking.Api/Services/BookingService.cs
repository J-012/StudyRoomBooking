using StudyRoomBooking.Api.DTOs;
using StudyRoomBooking.Api.Models;
using StudyRoomBooking.Api.Repositories;

namespace StudyRoomBooking.Api.Services;

public class BookingService : IBookingService
{
    // Booking rules.
    private const int MaxActiveBookingsPerUser = 3;
    private const int MaxCoursesPerBooking = 3;
    private const int MinDurationMinutes = 15;
    private const int MaxDurationMinutes = 180;
    private const int MaxAdvanceDays = 14;

    private readonly IBookingRepository _bookingRepository;
    private readonly IRoomRepository _roomRepository;
    private readonly ICourseRepository _courseRepository;

    public BookingService(
        IBookingRepository bookingRepository,
        IRoomRepository roomRepository,
        ICourseRepository courseRepository)
    {
        _bookingRepository = bookingRepository;
        _roomRepository = roomRepository;
        _courseRepository = courseRepository;
    }

    public async Task<List<BookingDto>> GetAllAsync(string currentUserId, bool isAdmin)
    {
        // Admins see every booking (null = no filter).
        List<StudySession> sessions =
            await _bookingRepository.GetAllAsync(isAdmin ? null : currentUserId);

        return sessions.Select(session => ToDto(session, currentUserId, isAdmin)).ToList();
    }

    public async Task<List<BookingDto>> GetOpenAsync(string? currentUserId, bool isAdmin)
    {
        List<StudySession> sessions = await _bookingRepository.GetUpcomingAsync();

        return sessions
            .Where(session => !session.IsPrivate
                || (currentUserId != null
                    && (session.OrganizerUserId == currentUserId || IsParticipant(session, currentUserId))))
            .Select(session => ToDto(session, currentUserId, isAdmin))
            .ToList();
    }

    public async Task<BookingDto?> GetByIdAsync(int id, string currentUserId, bool isAdmin)
    {
        StudySession? session = await _bookingRepository.GetByIdAsync(id);

        // Other people's bookings are treated as "not found" (404),
        // so nobody can fetch them by guessing an id.
        if (session == null || !CanSee(session, currentUserId, isAdmin))
        {
            return null;
        }

        return ToDto(session, currentUserId, isAdmin);
    }

    public async Task<BookingDto> CreateAsync(BookingRequestDto bookingDto, string currentUserId)
    {
        int activeBookings = await _bookingRepository.CountActiveBookingsForUserAsync(currentUserId);

        if (activeBookings >= MaxActiveBookingsPerUser)
        {
            throw new ArgumentException(
                $"You can have a maximum of {MaxActiveBookingsPerUser} active bookings at a time.");
        }

        await ValidateAsync(bookingDto, null, currentUserId);
        List<Course> courses = await RequireCoursesAsync(bookingDto.CourseCodes);

        StudySession session = new StudySession
        {
            Courses = courses,
            Subject = courses[0].Name, // Retain the legacy required field; the links are authoritative.
            Topic = bookingDto.Topic.Trim(),
            IsPrivate = bookingDto.IsPrivate,
            RoomId = bookingDto.RoomId,
            StartTime = bookingDto.StartTime,
            EndTime = bookingDto.EndTime,
            OrganizerUserId = currentUserId
        };

        StudySession createdSession = await _bookingRepository.AddAsync(session);

        return ToDto(createdSession, currentUserId, false);
    }

    public async Task<bool> UpdateAsync(
        int id,
        BookingRequestDto bookingDto,
        string currentUserId,
        bool isAdmin)
    {
        StudySession? session = await GetForManageAsync(id, currentUserId, isAdmin, "edit");

        if (session == null)
        {
            return false;
        }

        if (bookingDto.RoomId != session.RoomId)
        {
            throw new ArgumentException("The room cannot be changed while editing a booking. Create a new booking to use another room.");
        }

        Room room = await ValidateAsync(bookingDto, id, session.OrganizerUserId);

        // The selected room must still have enough seats for existing attendees.
        if (CountAttendees(session) > room.Capacity)
        {
            throw new ArgumentException(
                "The selected room is too small for the people who have joined this session.");
        }

        List<Course> courses = await RequireCoursesAsync(bookingDto.CourseCodes);
        // EF tracks the loaded course collection and updates the join table.
        session.Courses = courses;
        session.Subject = courses[0].Name;
        session.Topic = bookingDto.Topic.Trim();
        session.IsPrivate = bookingDto.IsPrivate;
        session.RoomId = bookingDto.RoomId;
        session.StartTime = bookingDto.StartTime;
        session.EndTime = bookingDto.EndTime;

        await _bookingRepository.SaveChangesAsync();

        return true;
    }

    public async Task<bool> DeleteAsync(int id, string currentUserId, bool isAdmin)
    {
        StudySession? session = await GetForManageAsync(id, currentUserId, isAdmin, "delete");

        if (session == null)
        {
            return false;
        }

        await _bookingRepository.DeleteAsync(session);

        return true;
    }

    public async Task<bool> JoinAsync(int id, string currentUserId)
    {
        StudySession? session = await _bookingRepository.GetByIdAsync(id);

        if (session == null)
        {
            return false;
        }

        if (session.EndTime < DateTime.Now)
        {
            throw new ArgumentException("This session has already ended.");
        }

        if (session.IsPrivate)
        {
            throw new ArgumentException("This session is private and cannot be joined.");
        }

        if (session.OrganizerUserId == currentUserId)
        {
            throw new ArgumentException("You are the organizer of this session.");
        }

        if (IsParticipant(session, currentUserId))
        {
            throw new ArgumentException("You have already joined this session.");
        }

        // The room's capacity limits how many can attend. The organizer takes one seat.
        if (CountAttendees(session) >= (session.Room?.Capacity ?? 0))
        {
            throw new ArgumentException("This session is full.");
        }

        await _bookingRepository.AddParticipantAsync(new SessionParticipant
        {
            StudySessionId = session.Id,
            UserId = currentUserId
        });

        return true;
    }

    public async Task<bool> LeaveAsync(int id, string currentUserId)
    {
        StudySession? session = await _bookingRepository.GetByIdAsync(id);

        if (session == null)
        {
            return false;
        }

        SessionParticipant? participant =
            session.Participants.FirstOrDefault(p => p.UserId == currentUserId);

        if (participant == null)
        {
            throw new ArgumentException("You have not joined this session.");
        }

        await _bookingRepository.RemoveParticipantAsync(participant);

        return true;
    }

    // Shared by update and delete. Returns null if the session does not exist,
    // and throws if it belongs to someone else.
    private async Task<StudySession?> GetForManageAsync(
        int id,
        string currentUserId,
        bool isAdmin,
        string action)
    {
        StudySession? session = await _bookingRepository.GetByIdAsync(id);

        if (session != null && !CanManage(session, currentUserId, isAdmin))
        {
            throw new UnauthorizedAccessException($"You can only {action} your own bookings.");
        }

        return session;
    }

    // Shared by create and update. Throws ArgumentException if a rule is broken,
    // otherwise returns the room.
    private async Task<Room> ValidateAsync(
        BookingRequestDto bookingDto,
        int? excludedSessionId,
        string? organizerUserId)
    {
        Room? room = await _roomRepository.GetByIdAsync(bookingDto.RoomId);

        if (room == null)
        {
            throw new ArgumentException("You must select a valid room.");
        }

        if (bookingDto.EndTime <= bookingDto.StartTime)
        {
            throw new ArgumentException("The end time must be after the start time.");
        }

        if (bookingDto.StartTime.Date != bookingDto.EndTime.Date)
        {
            throw new ArgumentException("The start and end times must be on the same date.");
        }

        TimeSpan quarterHour = TimeSpan.FromMinutes(15);
        if (bookingDto.StartTime.TimeOfDay.Ticks % quarterHour.Ticks != 0 ||
            bookingDto.EndTime.TimeOfDay.Ticks % quarterHour.Ticks != 0)
        {
            throw new ArgumentException("Times must be in 15-minute steps.");
        }

        if (bookingDto.EndTime.Date > DateTime.Today.AddDays(MaxAdvanceDays))
        {
            throw new ArgumentException($"You can book up to {MaxAdvanceDays} days in advance.");
        }

        double duration = (bookingDto.EndTime - bookingDto.StartTime).TotalMinutes;

        if (duration < MinDurationMinutes)
        {
            throw new ArgumentException($"A booking must last at least {MinDurationMinutes} minutes.");
        }

        if (duration > MaxDurationMinutes)
        {
            throw new ArgumentException("A booking cannot last longer than three hours.");
        }

        if (bookingDto.StartTime < DateTime.Now)
        {
            throw new ArgumentException("The start time cannot be in the past.");
        }

        bool hasConflict = await _bookingRepository.HasConflictAsync(
            bookingDto.RoomId,
            bookingDto.StartTime,
            bookingDto.EndTime,
            excludedSessionId);

        if (hasConflict)
        {
            throw new ArgumentException("The room is already booked during this time.");
        }

        if (organizerUserId != null && await _bookingRepository.HasOrganizerConflictAsync(
            organizerUserId, bookingDto.StartTime, bookingDto.EndTime, excludedSessionId))
        {
            throw new ArgumentException("You already have a booking during this time.");
        }

        return room;
    }

    // Validate all selections before modifying the booking or its course links.
    private async Task<List<Course>> RequireCoursesAsync(List<string>? codes)
    {
        if (codes == null || codes.Count < 1 || codes.Count > MaxCoursesPerBooking)
        {
            throw new ArgumentException($"Select between 1 and {MaxCoursesPerBooking} courses.");
        }

        var seen = new HashSet<string>(StringComparer.Ordinal);
        var courses = new List<Course>();

        foreach (string code in codes)
        {
            if (string.IsNullOrWhiteSpace(code))
                throw new ArgumentException("You must select valid courses.");

            string normalized = code.Trim().ToUpperInvariant();
            if (!seen.Add(normalized))
                throw new ArgumentException("A course can only be selected once per booking.");

            Course? course = await _courseRepository.GetByCodeAsync(normalized);
            if (course == null)
                throw new ArgumentException($"Course '{normalized}' does not exist.");

            courses.Add(course);
        }

        return courses;
    }

    // Organizer or admin may edit and delete.
    private static bool CanManage(StudySession session, string? currentUserId, bool isAdmin) =>
        isAdmin || (currentUserId != null && session.OrganizerUserId == currentUserId);

    private static bool IsParticipant(StudySession session, string? currentUserId) =>
        currentUserId != null && session.Participants.Any(participant => participant.UserId == currentUserId);

    private static bool CanSee(StudySession session, string? currentUserId, bool isAdmin) =>
        CanManage(session, currentUserId, isAdmin) || IsParticipant(session, currentUserId);

    // The organizer plus everyone who has joined.
    private static int CountAttendees(StudySession session) =>
        session.Participants.Count + (session.OrganizerUserId == null ? 0 : 1);

    private static BookingDto ToDto(StudySession session, string? currentUserId, bool isAdmin) => new()
    {
        Id = session.Id,
        Courses = session.Courses.OrderBy(course => course.CourseCode)
            .Select(course => new BookingCourseDto(course.CourseCode, course.Name)).ToList(),
        Subject = session.Courses.Count == 0
            ? session.Subject
            : string.Join(", ", session.Courses.OrderBy(course => course.CourseCode).Select(course => course.Name)),
        Topic = session.Topic,
        IsPrivate = session.IsPrivate,
        RoomId = session.RoomId,
        RoomNumber = session.Room?.RoomNumber ?? string.Empty,
        Building = session.Room?.Building?.Name ?? string.Empty,
        StartTime = session.StartTime,
        EndTime = session.EndTime,
        OrganizerName = session.Organizer?.FullName ?? "Unknown",
        Capacity = session.Room?.Capacity ?? 0,
        AttendeeCount = CountAttendees(session),
        CanManage = CanManage(session, currentUserId, isAdmin),
        IsOrganizer = currentUserId != null && session.OrganizerUserId == currentUserId,
        IsParticipant = IsParticipant(session, currentUserId)
    };
}
