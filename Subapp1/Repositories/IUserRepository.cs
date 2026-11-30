using StudyRoomBooking.Models;

namespace StudyRoomBooking.Repositories;

public interface IUserRepository
{
    Task<User?> GetByUserIdAsync(string userId);

    Task<bool> ExistsAsync(string userId);

    Task AddAsync(User user);
}
