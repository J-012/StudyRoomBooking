using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using StudyRoomBooking.Api.DTOs;
using StudyRoomBooking.Api.Models;
using StudyRoomBooking.Api.Services;

namespace StudyRoomBooking.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class CoursesController(ICourseService service, ILogger<CoursesController> logger) : ControllerBase
{
    // GET
    [HttpGet, AllowAnonymous]
    public async Task<ActionResult<List<CourseDto>>> GetAll() => Ok(await service.GetAllAsync());

    [HttpGet("{code}"), AllowAnonymous]
    public async Task<ActionResult<CourseDto>> GetByCode(string code)
    {
        var course = await service.GetByCodeAsync(code);
        return course == null ? NotFound() : Ok(course);
    }
    // POST
    [HttpPost, Authorize(Roles = Roles.Admin)]
    public async Task<ActionResult<CourseDto>> Create(CreateCourseDto request)
    {
        var course = await service.CreateAsync(request);
        logger.LogInformation("Course {CourseCode} created.", course.CourseCode);
        return CreatedAtAction(nameof(GetByCode), new { code = course.CourseCode }, course);
    }
    // PUT
    [HttpPut("{code}"), Authorize(Roles = Roles.Admin)]
    public async Task<IActionResult> Update(string code, UpdateCourseDto request)
    {
        if (!await service.UpdateAsync(code, request)) return NotFound();
        logger.LogInformation("Course {CourseCode} updated.", code);
        return NoContent();
    }
    // DELETE
    [HttpDelete("{code}"), Authorize(Roles = Roles.Admin)]
    public async Task<IActionResult> Delete(string code)
    {
        if (!await service.DeleteAsync(code)) return NotFound();
        logger.LogInformation("Course {CourseCode} deleted.", code);
        return NoContent();
    }
}
