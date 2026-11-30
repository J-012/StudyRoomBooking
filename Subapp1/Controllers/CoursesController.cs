using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using StudyRoomBooking.Models;
using StudyRoomBooking.Services;

namespace StudyRoomBooking.Controllers;

public class CoursesController(ICourseService courseService, ILogger<CoursesController> logger) : Controller
{
    // GET: /Courses
    [HttpGet]
    public async Task<IActionResult> Index() => View(await courseService.GetAllAsync());

    [Authorize(Roles = "Admin")]
    [HttpGet("/Admin/Courses")]
    // GET: /Admin/Courses
    public async Task<IActionResult> AdminIndex() => CourseView("Index", await courseService.GetAllAsync());

    [Authorize(Roles = "Admin")]
    [HttpGet("/Admin/Courses/Create")]
    public IActionResult AdminCreate() => CourseView("Create");
    // POST Admin/Courses/Create
    [Authorize(Roles = "Admin")]
    [HttpPost("/Admin/Courses/Create"), ValidateAntiForgeryToken]
    // Create a new course. Returns the form with errors if validation fails.
    public async Task<IActionResult> AdminCreate([Bind("CourseCode,Name,Description")] Course course)
    {
        if (!ModelState.IsValid) return CourseView("Create", course);

        var error = await courseService.CreateAsync(course);
        if (error is not null)
        {
            logger.LogWarning("Course {CourseCode} creation rejected: {Reason}", course.CourseCode, error);
            ModelState.AddModelError(string.Empty, error);
            return CourseView("Create", course);
        }

        logger.LogInformation("Course {CourseCode} created.", course.CourseCode);
        TempData["Success"] = "Course created successfully!";
        return RedirectToAction(nameof(AdminIndex));
    }
    // GET Admin/Courses
    [Authorize(Roles = "Admin")]
    [HttpGet("/Admin/Courses/Edit")]
    public async Task<IActionResult> AdminEdit(string courseCode)
    {
        var course = await courseService.GetByCourseCodeAsync(courseCode);
        return course is null ? NotFound() : CourseView("Edit", course);
    }
    // POST Admin/Courses/Edit
    [Authorize(Roles = "Admin")]
    [HttpPost("/Admin/Courses/Edit"), ValidateAntiForgeryToken]
    public async Task<IActionResult> AdminEdit(string courseCode, [Bind("CourseCode,Name,Description")] Course input)
    {
        var existingCourse = await courseService.GetByCourseCodeAsync(courseCode);
        if (existingCourse is null) return NotFound();
        if (!ModelState.IsValid) return CourseView("Edit", input);

        var error = await courseService.UpdateAsync(courseCode, input);
        if (error is not null)
        {
            logger.LogWarning("Course {CourseCode} update rejected: {Reason}", courseCode, error);
            // Keep the course code when showing the form again after an error.
            input.CourseCode = existingCourse.CourseCode;
            ModelState.Remove(nameof(input.CourseCode));
            ModelState.AddModelError(string.Empty, error);
            return CourseView("Edit", input);
        }

        logger.LogInformation("Course {CourseCode} updated.", courseCode);
        TempData["Success"] = "Course updated successfully!";
        return RedirectToAction(nameof(AdminIndex));
    }
    // POST Admin/Courses/Delete
    [Authorize(Roles = "Admin")]
    [HttpPost("/Admin/Courses/Delete"), ValidateAntiForgeryToken]
    public async Task<IActionResult> AdminDelete(string courseCode)
    {
        var error = await courseService.DeleteAsync(courseCode);
        if (error is null) logger.LogInformation("Course {CourseCode} deleted.", courseCode);
        else logger.LogWarning("Course {CourseCode} deletion rejected: {Reason}", courseCode, error);
        TempData[error is null ? "Success" : "Error"] = error ?? "Course deleted successfully!";
        return RedirectToAction(nameof(AdminIndex));
    }

    private ViewResult CourseView(string page, object? model = null) =>
        View($"~/Views/Admin/Courses/{page}.cshtml", model);
}
