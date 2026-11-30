
using StudyRoomBooking.Models;
using StudyRoomBooking.Repositories;

namespace StudyRoomBooking.Services;

public class RoomService : IRoomService
{
    private readonly IRoomRepository _roomRepository;

    public RoomService(IRoomRepository roomRepository)
    {
        _roomRepository = roomRepository;
    }

    public Task<Room?> GetByIdAsync(int id)
    {
        return _roomRepository.GetByIdAsync(id);
    }

    public async Task<string?> SaveAsync(Room room, List<int> amenityIds)
    {
        room.RoomNumber = room.RoomNumber?.Trim() ?? string.Empty;
        if (room.RoomNumber.Length == 0)
            return "Enter a room number.";

        if (!await _roomRepository.BuildingExistsAsync(room.BuildingId))
            return "Select an existing building.";

        // Remove duplicate IDs and check that every selected facility still exists.
        var selectedIds = amenityIds.Distinct().ToList();
        var validIds = await _roomRepository.GetValidAmenityIdsAsync(selectedIds);
        if (validIds.Count != selectedIds.Count)
            return "One or more selected facilities no longer exist.";

        await _roomRepository.SaveWithAmenitiesAsync(room, selectedIds);
        return null;
    }

    public async Task<string?> DeleteForAdminAsync(int id)
    {
        var room = await _roomRepository.GetByIdAsync(id);
        if (room is null) return "Room not found.";
        // Keep rooms that still have bookings.
        if (await _roomRepository.HasBookingsAsync(id))
            return "This room has bookings. Remove those bookings before deleting the room.";

        await _roomRepository.DeleteAsync(room);
        return null;
    }

    public Task<List<Room>> SearchAndFilterAsync(
        string? searchTerm,
        string? building,
        int? minCapacity,
        int? amenityId)
    {
        return _roomRepository.SearchAndFilterAsync(
            searchTerm,
            building,
            minCapacity,
            amenityId);
    }

    public async Task<List<Room>> SearchAndFilterByAvailabilityAsync(
        string? searchTerm,
        string? building,
        int? minCapacity,
        DateTime startTime,
        DateTime endTime,
        string status)
    {
        // Check the selected time range.
        if (startTime >= endTime)
        {
            throw new ArgumentException(
                "End time must be later than start time.");
        }

        // Find rooms that match the filters and have bookings in this time range.
        var rooms = await _roomRepository
            .SearchWithBookingsAsync(
                searchTerm,
                building,
                minCapacity,
                startTime,
                endTime);

        // Filter the rooms by their availability.
        return status switch
        {
            "available" => rooms
                .Where(r => !r.Bookings.Any())
                .ToList(),

            "booked" => rooms
                .Where(r => r.Bookings.Any())
                .ToList(),

            "all" => rooms,

            _ => throw new ArgumentException(
                "Invalid room status.")
        };
    }
}
