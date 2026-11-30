using StudyRoomBooking.Models;

namespace StudyRoomBooking.ViewModels.Admin;

public class AmenityManagerViewModel
{
    public IReadOnlyList<Amenity> Amenities { get; set; } = Array.Empty<Amenity>();
    // Return to this room after a facility change.
    public int? ReturnRoomId { get; set; }
}
