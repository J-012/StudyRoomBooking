using StudyRoomBooking.Models;
using StudyRoomBooking.ViewModels;
using StudyRoomBooking.ViewModels.Admin;

namespace StudyRoomBooking.Repositories;

public interface IBookingRepository
{
    Task<List<Booking>> GetByUserIdAsync(string userId);

    Task<List<Booking>> SearchJoinedAsync(string userId, JoinedRoomsViewModel filters);

    Task<List<Booking>> SearchPublicSessionsAsync(JoinRoomsViewModel filters, string? userId);
    Task<List<Booking>> SearchAdminAsync(AdminBookingsViewModel filters);
    Task<Booking?> GetByIdAsync(int bookingId);

    Task<Booking?> GetByIdForUserAsync(int bookingId, string? userId);

    // Pass the current booking ID when checking for conflicts during an edit.
    Task<bool> HasConflictAsync(Booking booking, int? excludedBookingId);
    Task<bool> HasOrganizerConflictAsync(Booking booking, int? excludedBookingId);
    Task<int> CountActiveBookingsAsync(string userId);

    Task AddAsync(Booking booking);

    Task SaveChangesAsync();

    Task DeleteAsync(Booking booking);

    Task<Booking?> GetWithParticipantsAsync(int bookingId);

}
