using StudyRoomBooking.Models;

namespace StudyRoomBooking.Services;

public interface IUserService
{
    Task<User?> AuthenticateAsync(string? userId, string? password);

    Task<UserRegistrationResult> RegisterAsync(
        string? userId,
        string? name,
        string? password,
        string? email,
        string? confirmPassword);
}
