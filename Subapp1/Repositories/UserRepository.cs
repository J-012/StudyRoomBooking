using Microsoft.EntityFrameworkCore;
using StudyRoomBooking.Models;

namespace StudyRoomBooking.Repositories;

public class UserRepository : IUserRepository
{
    private readonly StudyRoomDbContext _context;

    public UserRepository(StudyRoomDbContext context)
    {
        _context = context;
    }
    public Task<User?> GetByUserIdAsync(string userId)
    {
        return _context.Users.AsNoTracking().FirstOrDefaultAsync(user => user.UserId == userId);
    }

    public Task<bool> ExistsAsync(string userId)
    {
        return _context.Users.AnyAsync(user => user.UserId == userId);
    }

    public async Task AddAsync(User user)
    {
        _context.Users.Add(user);
        await _context.SaveChangesAsync();

    }
}
