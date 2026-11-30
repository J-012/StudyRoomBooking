using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using StudyRoomBooking.Models;
using StudyRoomBooking.Services;
using StudyRoomBooking.ViewModels;
using StudyRoomBooking.ViewModels.Admin;

namespace StudyRoomBooking.Controllers;

public class RoomsController(
    IRoomService roomService,
    IBuildingService buildingService,
    IAmenityService amenityService,
    ILogger<RoomsController> logger) : Controller
{
    [HttpGet]
    public async Task<IActionResult> Index([FromQuery] RoomsIndexViewModel filters)
    {
        filters.Buildings = (await buildingService.GetAllAsync()).Select(b => b.Name).ToList();

        if (filters.Date == default) filters.Date = DateTime.Today;

        // Check the times before combining them with the selected date.
        if (filters.StartTime < TimeSpan.Zero || filters.StartTime >= TimeSpan.FromDays(1))
            ModelState.AddModelError(nameof(filters.StartTime), "Choose a valid start time.");
        if (filters.EndTime < TimeSpan.Zero || filters.EndTime >= TimeSpan.FromDays(1))
            ModelState.AddModelError(nameof(filters.EndTime), "Choose a valid end time.");
        if (Request.Query.TryGetValue(nameof(filters.Date), out var dateInput) && string.IsNullOrWhiteSpace(dateInput.ToString()))
            ModelState.AddModelError(nameof(filters.Date), "Choose a booking date.");

        if (ModelState.IsValid)
        {
            var validation = BookingRules.ValidateTimeWindow(filters.Date.Date + filters.StartTime,
                filters.Date.Date + filters.EndTime, DateTime.Now);
            foreach (var error in validation.Errors)
            {
                var field = error.Key switch
                {
                    "StartClock" => nameof(filters.StartTime),
                    "EndClock" => nameof(filters.EndTime),
                    _ => nameof(filters.Date)
                };
                ModelState.AddModelError(field, error.Message);
            }
        }
        // Validate the status filter if it was provided.
        if (filters.Status is not ("all" or "available" or "booked"))
            ModelState.AddModelError(nameof(filters.Status), "Invalid room status.");

        if (!ModelState.IsValid)
        {
            filters.Rooms = new List<Room>();
            return View(filters);
        }

        var start = filters.Date.Date + filters.StartTime;
        var end = filters.Date.Date + filters.EndTime;
        filters.Rooms = await roomService.SearchAndFilterByAvailabilityAsync(
            filters.SearchTerm, filters.Building, filters.MinCapacity, start, end, filters.Status);

        return View(filters);
    }
    // GET Admin/Rooms
    [Authorize(Roles = "Admin")]
    [HttpGet("/Admin/Rooms")]
    public async Task<IActionResult> AdminIndex([FromQuery] AdminRoomsViewModel filters)
    {
        filters.Buildings = await buildingService.GetAllAsync();
        filters.Amenities = await amenityService.GetAllAsync();

        if (ModelState.IsValid)
        {
            var matchingRooms = await roomService.SearchAndFilterAsync(
                filters.SearchTerm, filters.Building, filters.MinCapacity, filters.AmenityId);
            filters.TotalCount = matchingRooms.Count;
            filters.Rooms = matchingRooms;
        }

        return View("~/Views/Admin/Rooms/Index.cshtml", filters);
    }
    // GET Admin/Rooms/Create
    [Authorize(Roles = "Admin")]
    [HttpGet("/Admin/Rooms/Create")]
    public async Task<IActionResult> AdminCreate() => RoomView("Create", await PopulateOptionsAsync(new RoomFormViewModel()));

    [Authorize(Roles = "Admin")]
    [HttpPost("/Admin/Rooms/Create"), ValidateAntiForgeryToken]
    public async Task<IActionResult> AdminCreate([Bind("RoomNumber,BuildingId,Capacity,AmenityIds")] RoomFormViewModel input)
    {
        if (!ModelState.IsValid) return RoomView("Create", await PopulateOptionsAsync(input));

        var room = new Room
        {
            RoomNumber = input.RoomNumber,
            BuildingId = input.BuildingId,
            Capacity = input.Capacity
        };
        var error = await roomService.SaveAsync(room, input.AmenityIds);
        if (error is not null)
        {
            ModelState.AddModelError(string.Empty, error);
            return RoomView("Create", await PopulateOptionsAsync(input));
        }

        logger.LogInformation("Room {RoomId} created.", room.Id);
        TempData["Success"] = "Room added.";
        return RedirectToAction(nameof(AdminIndex));
    }
    // GET Admin/Rooms/Edit/{id}
    [Authorize(Roles = "Admin")]
    [HttpGet("/Admin/Rooms/Edit/{id:int}")]
    public async Task<IActionResult> AdminEdit(int id)
    {
        var room = await roomService.GetByIdAsync(id);
        if (room is null) return NotFound();

        return RoomView("Edit", await PopulateOptionsAsync(new RoomFormViewModel
        {
            Id = room.Id,
            RoomNumber = room.RoomNumber,
            BuildingId = room.BuildingId,
            Capacity = room.Capacity,
            AmenityIds = room.RoomAmenities.Select(link => link.AmenityId).ToList()
        }));
    }
    // POST Admin/Rooms/Edit/{id}
    [Authorize(Roles = "Admin")]
    [HttpPost("/Admin/Rooms/Edit/{id:int}"), ValidateAntiForgeryToken]
    public async Task<IActionResult> AdminEdit(int id, [Bind("RoomNumber,BuildingId,Capacity,AmenityIds")] RoomFormViewModel input)
    {
        var room = await roomService.GetByIdAsync(id);
        if (room is null) return NotFound();
        input.Id = id;
        if (!ModelState.IsValid) return RoomView("Edit", await PopulateOptionsAsync(input));

        room.RoomNumber = input.RoomNumber;
        room.BuildingId = input.BuildingId;
        room.Capacity = input.Capacity;

        var error = await roomService.SaveAsync(room, input.AmenityIds);
        if (error is not null)
        {
            ModelState.AddModelError(string.Empty, error);
            return RoomView("Edit", await PopulateOptionsAsync(input));
        }

        logger.LogInformation("Room {RoomId} updated.", id);
        TempData["Success"] = "Room updated.";
        return RedirectToAction(nameof(AdminIndex));
    }
    // POST Admin/Rooms/Delete/{id}
    [Authorize(Roles = "Admin")]
    [HttpPost("/Admin/Rooms/Delete/{id:int}"), ValidateAntiForgeryToken]
    public async Task<IActionResult> AdminDelete(int id)
    {
        var error = await roomService.DeleteForAdminAsync(id);
        TempData[error is null ? "Success" : "Error"] = error ?? "Room deleted.";
        if (error is null) logger.LogInformation("Room {RoomId} deleted.", id);
        else logger.LogWarning("Room {RoomId} deletion rejected: {Reason}", id, error);
        return RedirectToAction(nameof(AdminIndex));
    }
    // Populate the building and amenity options for the room form.
    private async Task<RoomFormViewModel> PopulateOptionsAsync(RoomFormViewModel input)
    {
        input.Buildings = await buildingService.GetAllAsync();
        input.Amenities = await amenityService.GetAllAsync();
        return input;
    }

    private ViewResult RoomView(string page, RoomFormViewModel model) =>
        View($"~/Views/Admin/Rooms/{page}.cshtml", model);
}
