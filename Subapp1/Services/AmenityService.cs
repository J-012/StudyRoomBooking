using StudyRoomBooking.Models;
using StudyRoomBooking.Repositories;

namespace StudyRoomBooking.Services;

public class AmenityService(IAmenityRepository repository) : IAmenityService
{
    public Task<List<Amenity>> GetAllAsync() => repository.GetAllAsync();

    public async Task<string?> CreateAsync(Amenity amenity)
    {
        // Trim input before checking for an empty or duplicate name.
        amenity.Name = amenity.Name.Trim();
        amenity.Description = amenity.Description?.Trim();
        if (string.IsNullOrWhiteSpace(amenity.Name)) return "Enter a facility name.";
        if (await repository.NameExistsAsync(amenity.Name)) return "A facility with this name already exists.";
        await repository.AddAsync(amenity);
        return null;
    }

    public async Task<string?> UpdateAsync(int id, Amenity input)
    {
        var amenity = await repository.GetByIdAsync(id);
        if (amenity is null) return "Facility not found.";
        var name = input.Name.Trim();
        if (string.IsNullOrWhiteSpace(name)) return "Enter a facility name.";
        // Ignore this facility when checking whether the name is already used.
        if (await repository.NameExistsAsync(name, id)) return "A facility with this name already exists.";
        amenity.Name = name;
        amenity.Description = input.Description?.Trim();
        await repository.SaveChangesAsync();
        return null;
    }

    public async Task<string?> DeleteAsync(int id)
    {
        var amenity = await repository.GetByIdAsync(id);
        if (amenity is null) return "Facility not found.";
        // The database removes room links when a facility is deleted.
        await repository.DeleteAsync(amenity);
        return null;
    }
}
