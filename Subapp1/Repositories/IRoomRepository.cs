using StudyRoomBooking.Models;

namespace StudyRoomBooking.Repositories;

public interface IRoomRepository
{
    Task<List<Room>> GetAllAsync();

    Task<Room?> GetByIdAsync(int id);

    Task<bool> ExistsAsync(int id);

    Task DeleteAsync(Room room);

    Task<List<Room>> SearchAndFilterAsync(
        string? searchTerm,
        string? building,
        int? minCapacity,
        int? amenityId);

    Task<List<Room>> SearchWithBookingsAsync(
        string? searchTerm,
        string? building,
        int? minCapacity,
        DateTime startTime,
        DateTime endTime);

    Task<bool> BuildingExistsAsync(int buildingId);
    Task<bool> HasBookingsAsync(int roomId);
    Task<List<int>> GetValidAmenityIdsAsync(List<int> amenityIds);
    Task SaveWithAmenitiesAsync(Room room, List<int> amenityIds);
}
