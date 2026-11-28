
using Microsoft.EntityFrameworkCore;
using StudyRoomBooking.Models;

namespace StudyRoomBooking.Repositories;

public class ParticipantRepository : IParticipantRepository
{
    private readonly StudyRoomDbContext _context;

    public ParticipantRepository(StudyRoomDbContext context)
    {
        _context = context;
    }

    // Find participant by the authenticated user's ID.
    public Task<Participant?> GetByUserIdAsync(string userId)
    {
        return _context.Participants
            .FirstOrDefaultAsync(p => p.UserId == userId);
    }

    // Create a participant profile.
    public async Task AddAsync(Participant participant)
    {
        _context.Participants.Add(participant);
        await _context.SaveChangesAsync();
    }

    // Join a booking.
    public async Task AddToBookingAsync(
        BookingParticipant bookingParticipant)
    {
        _context.BookingParticipants.Add(bookingParticipant);

        await _context.SaveChangesAsync();
    }

    public async Task AddUsersToBookingAsync(
        int bookingId,
        IReadOnlyCollection<User> users)
    {
        // Load participant profiles in one query; EF links new profiles when saving the booking links.
        var userIds = users.Select(user => user.UserId).Distinct().ToList();
        var existing = await _context.Participants
            .Where(participant => userIds.Contains(participant.UserId))
            .ToDictionaryAsync(participant => participant.UserId);

        foreach (var userId in userIds)
        {
            if (!existing.TryGetValue(userId, out var participant))
            {
                participant = new Participant { UserId = userId };
                _context.Participants.Add(participant);
            }

            _context.BookingParticipants.Add(new BookingParticipant
            {
                BookingId = bookingId,
                Participant = participant
            });
        }

        await _context.SaveChangesAsync();
    }

    // Leave a booking.
    public async Task RemoveFromBookingAsync(
        BookingParticipant bookingParticipant)
    {
        _context.BookingParticipants.Remove(bookingParticipant);

        await _context.SaveChangesAsync();
    }
}
