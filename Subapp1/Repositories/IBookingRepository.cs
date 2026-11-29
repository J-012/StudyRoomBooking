using StudyRoomBooking.Models;
using StudyRoomBooking.ViewModels;
using StudyRoomBooking.ViewModels.Admin;

namespace StudyRoomBooking.Repositories;

public interface IBookingRepository
{
    // Get all bookings for a specific user by their user ID
    Task<List<Booking>> GetByUserIdAsync(string userId);

    Task<List<Booking>> SearchJoinedAsync(string userId, JoinedRoomsViewModel filters);

    Task<List<Booking>> SearchPublicSessionsAsync(JoinRoomsViewModel filters, string? userId);
    Task<List<Booking>> SearchAdminAsync(AdminBookingsViewModel filters);
    Task<Booking?> GetByIdAsync(int bookingId);

    // Get a specific booking for a user by booking ID and user ID.
    Task<Booking?> GetByIdForUserAsync(int bookingId, string? userId);

    // Check whether a booking conflicts with existing bookings.
    // excludedBookingId excludes a specific booking from the conflict check, for example during an update.
    Task<bool> HasConflictAsync(Booking booking, int? excludedBookingId);
    Task<bool> HasOrganizerConflictAsync(Booking booking, int? excludedBookingId);
    Task<int> CountActiveBookingsAsync(string userId);

    // Add a new booking.
    Task AddAsync(Booking booking);

    // Save changes to the database.
    Task SaveChangesAsync();

    // Delete an existing booking.
    Task DeleteAsync(Booking booking);

    Task<Booking?> GetWithParticipantsAsync(int bookingId);

}
