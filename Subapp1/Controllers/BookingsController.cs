using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using StudyRoomBooking.Models;
using StudyRoomBooking.Repositories;
using StudyRoomBooking.Services;
using StudyRoomBooking.ViewModels;
using StudyRoomBooking.ViewModels.Admin;

namespace StudyRoomBooking.Controllers;

/// <summary>
/// Handles study-session booking, enrollment, editing, and deletion workflows.
/// </summary>
[Authorize]
public class BookingsController : Controller
{
    // Repositories provide persistence access; services contain validation and enrollment business rules.
    private readonly IBookingRepository _bookingRepository;
    private readonly IRoomRepository _roomRepository;
    private readonly IUserRepository _userRepository;
    private readonly IBookingService _bookingService;
    private readonly ICourseService _courseService;
    private readonly IBuildingService _buildingService;
    private readonly ILogger<BookingsController> _logger;

    public BookingsController(
        IBookingRepository bookingRepository,
        IRoomRepository roomRepository,
        IUserRepository userRepository,
        IBookingService bookingService,
        ILogger<BookingsController> logger,
        ICourseService courseService,
        IBuildingService buildingService
    )
    {
        _bookingRepository = bookingRepository;
        _roomRepository = roomRepository;
        _userRepository = userRepository;
        _bookingService = bookingService;
        _logger = logger;
        _courseService = courseService;
        _buildingService = buildingService;
    }

    // GET: /Bookings
    /// <summary>
    /// Displays study sessions owned or created by the current user.
    /// </summary>
    [HttpGet]
    public async Task<IActionResult> Index()
    {
        // Get the current user's ID from the claims.
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);

        // If the user identifier is not found in the claims, return Unauthorized.
        if (string.IsNullOrWhiteSpace(userId))
        {
            return Unauthorized();
        }

        var viewModel = new BookingsIndexViewModel
        {
            MyBookings = await _bookingRepository.GetByUserIdAsync(userId)
        };

        return View(viewModel);
    }

    /// <summary>
    /// Searches sessions that the current user has joined, with optional building and course filters.
    /// </summary>
    [HttpGet]
    public async Task<IActionResult> JoinedRooms([FromQuery] JoinedRoomsViewModel filters)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrWhiteSpace(userId)) return Challenge();

        filters.Buildings = await _buildingService.GetAllAsync();
        filters.Courses = await _courseService.GetAllAsync();
        if (!IsValidStatus(filters.Status))
            ModelState.AddModelError(nameof(filters.Status), "Invalid status.");
        if (ModelState.IsValid)
            filters.Bookings = await _bookingRepository.SearchJoinedAsync(userId, filters);
        return View(filters);
    }

    /// <summary>
    /// Lists public study sessions available for a user to join.
    /// This action is available to both signed-in users and anonymous visitors.
    /// </summary>
    [AllowAnonymous]
    [HttpGet]
    public async Task<IActionResult> ToJoin([FromQuery] JoinRoomsViewModel filters)
    {
        filters.Buildings = await _buildingService.GetAllAsync();
        filters.Courses = await _courseService.GetAllAsync();
        if (filters.MinSeats is < 1 or > 100)
            ModelState.AddModelError(nameof(filters.MinSeats), "Choose between 1 and 100 free seats.");
        if (ModelState.IsValid)
            filters.Bookings = await _bookingRepository.SearchPublicSessionsAsync(
                filters, User.FindFirstValue(ClaimTypes.NameIdentifier));
        return View(filters);
    }

    /// <summary>
    /// Displays the administrator search and management view for all bookings.
    /// </summary>
    [Authorize(Roles = "Admin")]
    [HttpGet("/Admin/Bookings")]
    public async Task<IActionResult> AdminIndex([FromQuery] AdminBookingsViewModel filters)
    {
        filters.Buildings = await _buildingService.GetAllAsync();
        filters.Courses = await _courseService.GetAllAsync();
        if (!IsValidStatus(filters.Status))
            ModelState.AddModelError(nameof(filters.Status), "Invalid status.");
        if (ModelState.IsValid)
            filters.Bookings = await _bookingRepository.SearchAdminAsync(filters);
        return View("~/Views/Admin/Bookings/Index.cshtml", filters);
    }

    /// <summary>
    /// Presents the create-booking form after validating the selected room and time.
    /// </summary>
    [HttpGet]
    public async Task<IActionResult> Create(
        int? roomId,
        DateOnly? date,
        TimeOnly? startTime,
        TimeOnly? endTime)
    {
        if (!roomId.HasValue || !date.HasValue || !startTime.HasValue || !endTime.HasValue)
        {
            TempData["Error"] = "Choose an available room, date, and time before creating a study session.";
            return RedirectToAction("Index", "Rooms");
        }

        var selectedRoom = await _roomRepository.GetByIdAsync(roomId.Value);
        var candidate = new Booking
        {
            RoomId = roomId.Value,
            UserId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? string.Empty,
            StartTime = date.Value.ToDateTime(startTime.Value),
            EndTime = date.Value.ToDateTime(endTime.Value)
        };

        var validation = await _bookingService.ValidateAsync(candidate, null);
        if (selectedRoom is null || !validation.IsValid)
        {
            TempData["Error"] = validation.Errors.FirstOrDefault()?.Message ??
                "That room is no longer available for the selected time.";
            return RedirectToRooms(date, startTime, endTime);
        }

        var viewModel = new BookingFormViewModel
        {
            Courses = await _courseService.GetAllAsync(),
            SelectedRoom = selectedRoom,
            RoomId = selectedRoom.Id,
            StartDate = date.Value,
            StartClock = startTime.Value,
            EndClock = endTime.Value
        };

        return View(viewModel);
    }

    /// <summary>
    /// Validates and creates a booking for the current authenticated user.
    /// </summary>
    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Create([Bind("CourseCodes,Topic,RoomId,StartDate,StartClock,EndClock,IsPublic")] BookingFormViewModel viewModel)
    {
        var user = await GetCurrentUserAsync();

        if (user is null)
        {
            return Forbid();
        }

        if (!ModelState.IsValid)
        {
            return await ReturnBookingFormAsync(viewModel);
        }

        var selectedCodes = await ValidateCourseSelectionAsync(viewModel);
        if (selectedCodes is null) return await ReturnBookingFormAsync(viewModel);

        var booking = CreateBooking(viewModel, user, selectedCodes);

        AddValidationErrors(await _bookingService.ValidateAsync(booking, null));

        if (!ModelState.IsValid)
        {
            return await ReturnBookingFormAsync(viewModel);
        }

        await _bookingRepository.AddAsync(booking);

        _logger.LogInformation(
            "Booking {BookingId} created for room {RoomId} and courses {CourseCodes}.",
            booking.BookingId,
            booking.RoomId,
            string.Join(", ", selectedCodes)
        );

        return RedirectToAction(nameof(Index));
    }

    /// <summary>
    /// Loads an existing booking for editing by its owner.
    /// </summary>
    [HttpGet]
    public async Task<IActionResult> Edit(int id)
    {
        var booking = await GetBookingForCurrentUserAsync(id);

        if (booking is null)
        {
            return NotFound();
        }

        return View(await BuildBookingFormAsync(booking));
    }

    /// <summary>
    /// Loads an existing booking for editing in the administrator interface.
    /// </summary>
    [Authorize(Roles = "Admin")]
    [HttpGet("/Admin/Bookings/Edit/{id:int}")]
    public async Task<IActionResult> AdminEdit(int id)
    {
        var booking = await _bookingRepository.GetByIdAsync(id);
        return booking is null ? NotFound() : View("~/Views/Admin/Bookings/Edit.cshtml", await BuildBookingFormAsync(booking));
    }

    private async Task<BookingFormViewModel> BuildBookingFormAsync(Booking booking)
    {
        // Convert the persisted booking back into the fields used by the booking form.
        return new BookingFormViewModel
        {
            BookingId = booking.BookingId,

            IsPublic = booking.IsPublic,
            CourseCodes = booking.BookingCourses.Count > 0
                ? booking.BookingCourses.Select(link => link.CourseCode).ToList()
                : booking.CourseCode is null ? new List<string>() : new List<string> { booking.CourseCode },
            Topic = booking.Topic,
            RoomId = booking.RoomId,

            Rooms = await _roomRepository.GetAllAsync(),
            Courses = await _courseService.GetAllAsync(),

            StartDate = DateOnly.FromDateTime(booking.StartTime),

            StartClock = TimeOnly.FromDateTime(booking.StartTime),

            EndClock = TimeOnly.FromDateTime(booking.EndTime),
        };

    }

    /// <summary>
    /// Applies validated changes to a booking owned by the current user.
    /// </summary>
    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Edit(int id, BookingFormViewModel viewModel)
    {
        var existingBooking = await GetBookingForCurrentUserAsync(id);

        if (existingBooking is null)
        {
            return NotFound();
        }

        return await SaveEditAsync(existingBooking, viewModel, false);
    }

    /// <summary>
    /// Applies validated changes to a booking in the administrator interface.
    /// </summary>
    [Authorize(Roles = "Admin")]
    [HttpPost("/Admin/Bookings/Edit/{id:int}"), ValidateAntiForgeryToken]
    public async Task<IActionResult> AdminEdit(int id, BookingFormViewModel viewModel)
    {
        var booking = await _bookingRepository.GetByIdAsync(id);
        return booking is null ? NotFound() : await SaveEditAsync(booking, viewModel, true);
    }

    private async Task<IActionResult> SaveEditAsync(Booking existingBooking, BookingFormViewModel viewModel, bool admin)
    {
        // Keep the existing entity and update only editable booking fields.
        var id = existingBooking.BookingId;
        viewModel.BookingId = id;

        if (!ModelState.IsValid)
        {
            return await ReturnEditFormAsync(viewModel, admin);
        }

        var selectedCodes = await ValidateCourseSelectionAsync(viewModel);
        if (selectedCodes is null) return await ReturnEditFormAsync(viewModel, admin);

        var candidate = new Booking
        {
            BookingId = existingBooking.BookingId,
            UserId = existingBooking.UserId,
            UserName = existingBooking.UserName,

            CourseCode = selectedCodes[0],
            Topic = viewModel.Topic,
            RoomId = viewModel.RoomId,

            StartTime = viewModel.StartDate.ToDateTime(viewModel.StartClock),

            EndTime = viewModel.StartDate.ToDateTime(viewModel.EndClock),
        };

        AddValidationErrors(await _bookingService.ValidateAsync(candidate, id));
        var selectedRoom = await _roomRepository.GetByIdAsync(candidate.RoomId);
        if (selectedRoom != null && existingBooking.Participants.Count + 1 > selectedRoom.Capacity)
        {
            ModelState.AddModelError(nameof(viewModel.RoomId), "The room is too small for the existing participants.");
        }

        if (!ModelState.IsValid)
        {
            return await ReturnEditFormAsync(viewModel, admin);
        }

        existingBooking.CourseCode = candidate.CourseCode;
        SyncBookingCourses(existingBooking, selectedCodes);
        existingBooking.Topic = candidate.Topic;
        existingBooking.RoomId = candidate.RoomId;
        existingBooking.StartTime = candidate.StartTime;
        existingBooking.EndTime = candidate.EndTime;
        existingBooking.IsPublic = viewModel.IsPublic;

        await _bookingRepository.SaveChangesAsync();

        _logger.LogInformation(
            "Booking {BookingId} was updated. Courses: {CourseCodes}.",
            existingBooking.BookingId,
            string.Join(", ", selectedCodes)
        );

        return admin ? RedirectToAction(nameof(AdminIndex)) : RedirectToAction(nameof(Index));
    }

    private async Task<IActionResult> ReturnEditFormAsync(BookingFormViewModel viewModel, bool admin)
    {
        // Restore dropdown data so validation errors do not leave an empty edit form.
        viewModel.Rooms = await _roomRepository.GetAllAsync();
        viewModel.Courses = await _courseService.GetAllAsync();
        return admin ? View("~/Views/Admin/Bookings/Edit.cshtml", viewModel) : View("Edit", viewModel);
    }

    /// <summary>
    /// Deletes a booking when it belongs to the current user.
    /// </summary>
    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Delete(int id)
    {
        var booking = await GetBookingForCurrentUserAsync(id);

        if (booking is null)
        {
            _logger.LogWarning(
                "Attempted to delete booking {BookingId}, but it was not found.",
                id
            );

            return NotFound();
        }

        await _bookingRepository.DeleteAsync(booking);

        _logger.LogInformation("Booking {BookingId} was deleted.", id);

        return RedirectToAction(nameof(Index));
    }

    /// <summary>
    /// Deletes any booking from the administrator interface.
    /// </summary>
    [Authorize(Roles = "Admin")]
    [HttpPost("/Admin/Bookings/Delete/{id:int}"), ValidateAntiForgeryToken]
    public async Task<IActionResult> AdminDelete(int id)
    {
        var booking = await _bookingRepository.GetByIdAsync(id);
        if (booking is null) return NotFound();

        await _bookingRepository.DeleteAsync(booking);
        _logger.LogInformation("Admin {AdminId} deleted booking {BookingId}.",
            User.FindFirstValue(ClaimTypes.NameIdentifier), id);
        TempData["Success"] = "Booking deleted.";
        return RedirectToAction(nameof(AdminIndex));
    }

    private async Task<User?> GetCurrentUserAsync()
    {
        // Resolve the ASP.NET identity claim to the application's User entity.
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);

        return string.IsNullOrEmpty(userId) ? null : await _userRepository.GetByUserIdAsync(userId);
    }

    private Task<Booking?> GetBookingForCurrentUserAsync(int id)
    {
        // Limit ownership checks to the booking repository query for the signed-in user.
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);

        return _bookingRepository.GetByIdForUserAsync(id, userId);
    }

    private async Task<IActionResult> ReturnBookingFormAsync(BookingFormViewModel viewModel)
    {
        // Re-populate room and course selections after model or booking validation fails.
        viewModel.SelectedRoom = await _roomRepository.GetByIdAsync(viewModel.RoomId);
        viewModel.Rooms = await _roomRepository.GetAllAsync();
        viewModel.Courses = await _courseService.GetAllAsync();

        return View(viewModel);
    }

    private void AddValidationErrors(BookingValidationResult validationResult)
    {
        // Map service-level validation failures onto MVC fields and the error summary.
        foreach (var error in validationResult.Errors)
        {
            ModelState.AddModelError(error.Key, error.Message);
        }
    }

    private async Task<List<string>?> ValidateCourseSelectionAsync(BookingFormViewModel viewModel)
    {
        // Normalize course codes and verify that every selected code exists.
        var selectedCodes = (viewModel.CourseCodes ?? new List<string>())
            .Where(code => !string.IsNullOrWhiteSpace(code))
            .Select(code => code.Trim().ToUpperInvariant())
            .ToList();

        var availableCodes = (await _courseService.GetAllAsync())
            .Select(course => course.CourseCode)
            .ToHashSet(StringComparer.OrdinalIgnoreCase);

        if (selectedCodes.Count < 1 || selectedCodes.Count > BookingRules.MaxCourses ||
            selectedCodes.Distinct(StringComparer.Ordinal).Count() != selectedCodes.Count ||
            selectedCodes.Any(code => !availableCodes.Contains(code)))
        {
            ModelState.AddModelError(nameof(viewModel.CourseCodes), $"Select between one and {BookingRules.MaxCourses} distinct, valid courses.");
            return null;
        }

        viewModel.CourseCodes = selectedCodes;
        return selectedCodes;
    }

    private static void SyncBookingCourses(Booking booking, IReadOnlyCollection<string> selectedCodes)
    {
        // Update the many-to-many links without replacing the tracked booking or its participants.
        var selected = selectedCodes.ToHashSet(StringComparer.Ordinal);
        foreach (var link in booking.BookingCourses.Where(link => !selected.Contains(link.CourseCode)).ToList())
            booking.BookingCourses.Remove(link);

        var existing = booking.BookingCourses.Select(link => link.CourseCode).ToHashSet(StringComparer.Ordinal);
        foreach (var code in selected.Where(code => !existing.Contains(code)))
            booking.BookingCourses.Add(new BookingCourse { CourseCode = code });
    }

    private static Booking CreateBooking(BookingFormViewModel viewModel, User user, IReadOnlyList<string> selectedCodes)
    {
        // Build the persistence entity and also preserve the primary course for backward compatibility.
        return new Booking
        {
            UserId = user.UserId,
            UserName = user.Name,
            IsPublic = viewModel.IsPublic,
            CourseCode = selectedCodes[0],
            BookingCourses = selectedCodes.Select(code => new BookingCourse { CourseCode = code }).ToList(),
            Topic = viewModel.Topic,
            RoomId = viewModel.RoomId,

            StartTime = viewModel.StartDate.ToDateTime(viewModel.StartClock),

            EndTime = viewModel.StartDate.ToDateTime(viewModel.EndClock),
        };
    }

    // Only these status values are accepted in booking search views.
    private static bool IsValidStatus(string? status) =>
        status is "all" or "upcoming" or "in-progress" or "completed";

    private IActionResult RedirectToRooms(DateOnly? date, TimeOnly? startTime, TimeOnly? endTime)
    {
        // Preserve the selected search values when redirecting back to room availability.
        return RedirectToAction("Index", "Rooms", new
        {
            date,
            startTime,
            endTime
        });
    }


    /// <summary>
    /// Adds the current user to a public or joinable study session.
    /// </summary>
    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Join(int id)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);

        if (string.IsNullOrWhiteSpace(userId))
        {
            return Challenge();
        }

        var result = await _bookingService.JoinAsync(id, userId);

        if (result.IsSuccess)
        {
            TempData["Success"] = "You successfully joined the study session.";

            _logger.LogInformation(
                "User {UserId} joined booking {BookingId}.",
                userId,
                id
            );
        }
        else
        {
            TempData["Error"] = result.Error ?? "Unable to join the session.";

            _logger.LogWarning(
                "User {UserId} could not join booking {BookingId}: {Reason}",
                userId,
                id,
                result.Error
            );
        }

        return RedirectToAction(nameof(ToJoin));
    }

    /// <summary>
    /// Removes the current user from a study session.
    /// The optional redirect controls whether the user returns to joined or available sessions.
    /// </summary>
    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Leave(int id, bool returnToJoin = false)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);

        if (string.IsNullOrWhiteSpace(userId))
        {
            return Challenge();
        }

        var result = await _bookingService.LeaveAsync(id, userId);

        if (result.IsSuccess)
        {
            TempData["Success"] = "You successfully left the study session.";

            _logger.LogInformation(
                "User {UserId} left booking {BookingId}.",
                userId,
                id
            );
        }
        else
        {
            TempData["Error"] = result.Error ?? "Unable to leave the session.";

            _logger.LogWarning(
                "User {UserId} could not leave booking {BookingId}: {Reason}",
                userId,
                id,
                result.Error
            );
        }

        return RedirectToAction(returnToJoin ? nameof(ToJoin) : nameof(JoinedRooms));
    }

    /// <summary>
    /// Adds one or more existing users to a private session owned by the current user.
    /// usernames may be supplied as comma-, semicolon-, or newline-separated values.
    /// </summary>
    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> AddParticipants(int id, string? userIds)
    {
        var ownerUserId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrWhiteSpace(ownerUserId))
        {
            return Challenge();
        }

        if (await _bookingRepository.GetByIdForUserAsync(id, ownerUserId) is null)
        {
            return NotFound();
        }

        if (userIds is not null && userIds.Length > 2000)
        {
            TempData["Error"] = "Enter no more than 2,000 characters of usernames.";
            return RedirectToAction(nameof(Edit), new { id });
        }

        var requestedUserIds = (userIds ?? string.Empty)
            .Split(
                new[] { ',', ';', '\r', '\n' },
                StringSplitOptions.RemoveEmptyEntries |
                    StringSplitOptions.TrimEntries)
            .Distinct(StringComparer.Ordinal)
            .ToList();

        var users = new List<User>();
        foreach (var requestedUserId in requestedUserIds)
        {
            var user = await _userRepository.GetByUserIdAsync(requestedUserId);
            if (user is null)
            {
                TempData["Error"] = $"Username '{requestedUserId}' was not found.";
                return RedirectToAction(nameof(Edit), new { id });
            }

            users.Add(user);
        }

        var result = await _bookingService.AddParticipantsAsync(
            id,
            ownerUserId,
            users);

        if (result.IsSuccess)
        {
            TempData["Success"] = "Users were added to the private session.";
            _logger.LogInformation(
                "Owner {UserId} added participants to booking {BookingId}.",
                ownerUserId,
                id);
        }
        else
        {
            TempData["Error"] = result.Error ?? "Unable to add participants.";
            _logger.LogWarning(
                "Owner {UserId} could not add participants to booking {BookingId}: {Reason}",
                ownerUserId,
                id,
                result.Error);
        }

        return RedirectToAction(nameof(Edit), new { id });
    }

}
