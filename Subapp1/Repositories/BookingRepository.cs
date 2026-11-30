using Microsoft.EntityFrameworkCore;
using StudyRoomBooking.Models;
using StudyRoomBooking.ViewModels;
using StudyRoomBooking.ViewModels.Admin;

namespace StudyRoomBooking.Repositories;

public class BookingRepository : IBookingRepository
{
    private readonly StudyRoomDbContext _context;

    public BookingRepository(StudyRoomDbContext context)
    {
        _context = context;
    }

    public Task<List<Booking>> GetByUserIdAsync(string userId)
    {
        return DetailsQuery()
            .Where(booking => booking.UserId == userId)
            .OrderBy(booking => booking.StartTime)
            .ToListAsync();
    }

    public Task<List<Booking>> SearchJoinedAsync(string userId, JoinedRoomsViewModel filters)
    {
        var query = ApplyCommonFilters(DetailsQuery().Where(booking =>
                booking.Participants.Any(participant => participant.Participant.UserId == userId)),
            filters.Search, filters.BuildingId, filters.CourseCode, filters.Date);
        query = ApplyStatusFilter(query, filters.Status, DateTime.Now);
        return query.OrderByDescending(booking => booking.StartTime).ToListAsync();
    }

    public Task<List<Booking>> SearchPublicSessionsAsync(JoinRoomsViewModel filters, string? userId)
    {
        var query = DetailsQuery().Where(booking => booking.IsPublic && booking.StartTime > DateTime.Now &&
            booking.Room != null && (booking.Room.Capacity > booking.Participants.Count + 1 ||
                (userId != null && booking.Participants.Any(participant => participant.Participant.UserId == userId))));
        query = ApplyCommonFilters(query, filters.Search, filters.BuildingId, filters.CourseCode, filters.Date);
        if (filters.MinSeats is > 0)
            query = query.Where(booking => booking.Room != null &&
                booking.Room.Capacity - booking.Participants.Count - 1 >= filters.MinSeats);
        return query.OrderBy(booking => booking.StartTime).ToListAsync();
    }

    public Task<List<Booking>> SearchAdminAsync(AdminBookingsViewModel filters)
    {
        var query = ApplyCommonFilters(DetailsQuery(), filters.Search, filters.BuildingId,
            filters.CourseCode, filters.Date);
        query = ApplyStatusFilter(query, filters.Status, DateTime.Now);
        return query.OrderByDescending(booking => booking.StartTime).ToListAsync();
    }

    public Task<Booking?> GetByIdAsync(int bookingId) => _context.Bookings
        .Include(booking => booking.BookingCourses)
        .Include(booking => booking.Participants)
        .AsSplitQuery()
        .FirstOrDefaultAsync(booking => booking.BookingId == bookingId);

    // Load courses and participants separately to avoid duplicate result rows.
    private IQueryable<Booking> DetailsQuery() => _context.Bookings.AsNoTracking().AsSplitQuery()
        .Include(booking => booking.Room).ThenInclude(room => room!.Building)
        .Include(booking => booking.BookingCourses)
        .Include(booking => booking.Participants).ThenInclude(participant => participant.Participant);

    private static IQueryable<Booking> ApplyCommonFilters(IQueryable<Booking> query, string? search,
        int? buildingId, string? courseCode, DateOnly? date)
    {
        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLowerInvariant();
            query = query.Where(booking => booking.Topic.ToLower().Contains(term) ||
                booking.UserName.ToLower().Contains(term) ||
                booking.Room!.RoomNumber.ToLower().Contains(term) ||
                booking.Room.Building!.Name.ToLower().Contains(term) ||
                booking.BookingCourses.Any(link => link.CourseCode.ToLower().Contains(term) ||
                    link.Course!.Name.ToLower().Contains(term)));
        }
        if (buildingId is > 0)
            query = query.Where(booking => booking.Room!.BuildingId == buildingId);
        if (!string.IsNullOrWhiteSpace(courseCode))
            query = query.Where(booking => booking.BookingCourses.Any(link => link.CourseCode == courseCode));
        if (date.HasValue)
        {
            var start = date.Value.ToDateTime(TimeOnly.MinValue);
            var end = start.AddDays(1);
            query = query.Where(booking => booking.StartTime >= start && booking.StartTime < end);
        }
        return query;
    }

    // Calculate status from the current time; no scheduled update is needed.
    private static IQueryable<Booking> ApplyStatusFilter(
        IQueryable<Booking> query, string status, DateTime now) => status switch
    {
        "upcoming" => query.Where(booking => booking.StartTime > now),
        "in-progress" => query.Where(booking => booking.StartTime <= now && booking.EndTime > now),
        "completed" => query.Where(booking => booking.EndTime <= now),
        _ => query
    };

    public Task<Booking?> GetByIdForUserAsync(int bookingId, string? userId)
    {
        return _context.Bookings
            .Include(booking => booking.BookingCourses)
            .Include(booking => booking.Participants)
            .AsSplitQuery()
            .FirstOrDefaultAsync(booking =>
                booking.BookingId == bookingId && booking.UserId == userId);
    }

    // Adjacent bookings do not overlap because the end time is not included.
    private IQueryable<Booking> Overlapping(Booking booking, int? excludedBookingId) =>
        _context.Bookings.Where(existing =>
            (excludedBookingId == null || existing.BookingId != excludedBookingId) &&
            booking.StartTime < existing.EndTime && booking.EndTime > existing.StartTime);

    public Task<bool> HasConflictAsync(Booking booking, int? excludedBookingId) =>
        Overlapping(booking, excludedBookingId).AnyAsync(existing => existing.RoomId == booking.RoomId);

    public Task<bool> HasOrganizerConflictAsync(Booking booking, int? excludedBookingId) =>
        Overlapping(booking, excludedBookingId).AnyAsync(existing => existing.UserId == booking.UserId);

    public Task<int> CountActiveBookingsAsync(string userId)
    {
        var now = DateTime.Now;
        return _context.Bookings.CountAsync(booking => booking.UserId == userId && booking.EndTime >= now);
    }

    public async Task AddAsync(Booking booking)
    {
        _context.Bookings.Add(booking);
        await _context.SaveChangesAsync();

    }

    public Task SaveChangesAsync()
    {
        return _context.SaveChangesAsync();
    }

    public async Task DeleteAsync(Booking booking)
    {
        _context.Bookings.Remove(booking);
        await _context.SaveChangesAsync();
    }

    public Task<Booking?> GetWithParticipantsAsync(int bookingId)
    {
        return _context.Bookings
            .Include(b => b.Room)
            .Include(b => b.Participants)
                .ThenInclude(bp => bp.Participant)
            .FirstOrDefaultAsync(b => b.BookingId == bookingId);
    }
}
