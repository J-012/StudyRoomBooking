using Microsoft.EntityFrameworkCore;
using StudyRoomBooking.Models;

namespace StudyRoomBooking.Repositories;

public class RoomRepository : IRoomRepository
{
    private readonly StudyRoomDbContext _context;

    public RoomRepository(StudyRoomDbContext context)
    {
        _context = context;
    }

    // Use the same detail query for listing and editing rooms.
    private IQueryable<Room> RoomsWithDetails => _context.Rooms
        .Include(room => room.Building)
        .Include(room => room.RoomAmenities).ThenInclude(link => link.Amenity);

    public Task<List<Room>> GetAllAsync() => RoomsWithDetails.AsNoTracking()
        .OrderBy(room => room.Building!.Name).ThenBy(room => room.RoomNumber).ToListAsync();

    public Task<Room?> GetByIdAsync(int id) => RoomsWithDetails
        .FirstOrDefaultAsync(room => room.Id == id);

    // Check whether a room exists by ID.
    public Task<bool> ExistsAsync(int id)
    {
        return _context.Rooms.AnyAsync(room => room.Id == id);
    }

    // Delete an existing room.
    public async Task DeleteAsync(Room room)
    {
        _context.Rooms.Remove(room);
        await _context.SaveChangesAsync();
    }

    // Search and filter rooms.
    public async Task<List<Room>> SearchAndFilterAsync(
        string? searchTerm,
        string? building,
        int? minCapacity,
        int? amenityId)
    {
        var query = FilterRooms(searchTerm, building, minCapacity);

        if (amenityId.HasValue)
        {
            query = query.Where(room =>
                room.RoomAmenities.Any(link => link.AmenityId == amenityId.Value));
        }

        return await query
            .Include(room => room.Building)
            .Include(room => room.RoomAmenities).ThenInclude(link => link.Amenity)
            .OrderBy(room => room.Building!.Name)
            .ThenBy(room => room.RoomNumber)
            .ToListAsync();
    }

    public async Task<List<Room>> SearchWithBookingsAsync(
        string? searchTerm,
        string? building,
        int? minCapacity,
        DateTime startTime,
        DateTime endTime)
    {
        var query = FilterRooms(searchTerm, building, minCapacity);

        // Load bookings that overlap the selected time interval.
        return await query
            .Include(room => room.Building)
            .Include(room => room.RoomAmenities).ThenInclude(ra => ra.Amenity)
            .Include(room => room.Bookings
                .Where(booking =>
                    booking.StartTime < endTime &&
                    booking.EndTime > startTime))
                .ThenInclude(booking => booking.Participants)
                    .ThenInclude(bp => bp.Participant)
            .OrderBy(room => room.Building!.Name)
            .ThenBy(room => room.RoomNumber)
            .ToListAsync();
    }

    private IQueryable<Room> FilterRooms(string? searchTerm, string? building, int? minCapacity)
    {
        var query = _context.Rooms.AsNoTracking().AsSplitQuery();
        if (!string.IsNullOrWhiteSpace(searchTerm))
        {
            var term = searchTerm.Trim().ToLowerInvariant();
            query = query.Where(room => room.RoomNumber.ToLower().Contains(term) ||
                room.Building!.Name.ToLower().Contains(term));
        }

        if (!string.IsNullOrWhiteSpace(building))
        {
            var selectedBuilding = building.Trim();
            query = query.Where(room => room.Building!.Name == selectedBuilding);
        }

        if (minCapacity.HasValue)
            query = query.Where(room => room.Capacity >= minCapacity.Value);

        return query;
    }

    public Task<bool> BuildingExistsAsync(int buildingId) =>
        _context.Buildings.AnyAsync(b => b.Id == buildingId);

    public Task<bool> HasBookingsAsync(int roomId) =>
        _context.Bookings.AnyAsync(b => b.RoomId == roomId);

    public Task<List<int>> GetValidAmenityIdsAsync(List<int> amenityIds) =>
        _context.Amenities.Where(a => amenityIds.Contains(a.Id))
            .Select(a => a.Id).ToListAsync();

    public async Task SaveWithAmenitiesAsync(Room room, List<int> amenityIds)
    {
        // Edit receives a tracked room with its links loaded; create attaches a new room.
        var selected = amenityIds.ToHashSet();
        foreach (var link in room.RoomAmenities.Where(ra => !selected.Contains(ra.AmenityId)).ToList())
            _context.RoomAmenities.Remove(link);

        foreach (var id in selected.Except(room.RoomAmenities.Select(ra => ra.AmenityId)))
            room.RoomAmenities.Add(new RoomAmenity { AmenityId = id });

        if (room.Id == 0) _context.Rooms.Add(room);
        await _context.SaveChangesAsync();
    }

}
