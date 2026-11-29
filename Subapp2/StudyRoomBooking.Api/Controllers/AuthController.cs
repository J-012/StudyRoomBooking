using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using StudyRoomBooking.Api.DTOs;
using StudyRoomBooking.Api.Models;
using StudyRoomBooking.Api.Services;

namespace StudyRoomBooking.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly UserManager<ApplicationUser> _userManager;
    private readonly ITokenService _tokenService;
    private readonly ILogger<AuthController> _logger;

    public AuthController(
        UserManager<ApplicationUser> userManager,
        ITokenService tokenService,
        ILogger<AuthController> logger)
    {
        _userManager = userManager;
        _tokenService = tokenService;
        _logger = logger;
    }

    // New users are always students.
    [HttpPost("register")]
    public async Task<ActionResult<AuthResponseDto>> Register(RegisterDto registerDto)
    {
        string userId = !string.IsNullOrWhiteSpace(registerDto.UserId)
            ? registerDto.UserId.Trim()
            : !string.IsNullOrWhiteSpace(registerDto.StudentNumber)
                ? registerDto.StudentNumber.Trim()
                : registerDto.Email.Trim();

        ApplicationUser user = new ApplicationUser
        {
            UserName = userId,
            Email = registerDto.Email.Trim(),
            FullName = registerDto.FullName.Trim(),
            StudentNumber = registerDto.StudentNumber?.Trim() ?? string.Empty
        };

        IdentityResult result = await _userManager.CreateAsync(user, registerDto.Password);

        if (!result.Succeeded)
        {
            // email already taken or password too weak.
            foreach (IdentityError error in result.Errors)
            {
                ModelState.AddModelError(string.Empty, error.Description);
            }

            return ValidationProblem(ModelState);
        }

        await _userManager.AddToRoleAsync(user, Roles.Student);

        _logger.LogInformation("New user registered: {Email}", user.Email);

        return Ok(await CreateAuthResponseAsync(user));
    }
    // LOGIN 
    [HttpPost("login")]
    public async Task<ActionResult<AuthResponseDto>> Login(LoginDto loginDto)
    {
        string? identity = string.IsNullOrWhiteSpace(loginDto.UserId)
            ? loginDto.Email
            : loginDto.UserId;
        if (string.IsNullOrWhiteSpace(identity))
        {
            return BadRequest("Enter a username or email address.");
        }

        ApplicationUser? user = await _userManager.FindByNameAsync(identity.Trim())
            ?? await _userManager.FindByEmailAsync(identity.Trim());

        if (user == null || !await _userManager.CheckPasswordAsync(user, loginDto.Password))
        {
            _logger.LogWarning("Login failed for {Identity}", identity);
            return Unauthorized("Invalid username or password.");
        }

        _logger.LogInformation("User logged in: {UserId}", user.UserName);

        return Ok(await CreateAuthResponseAsync(user));
    }

    // Shared by register and login.
    private async Task<AuthResponseDto> CreateAuthResponseAsync(ApplicationUser user)
    {
        IList<string> roles = await _userManager.GetRolesAsync(user);

        return new AuthResponseDto
        {
            Token = _tokenService.CreateToken(user, roles),
            Email = user.Email!,
            UserId = user.UserName ?? user.Email!,
            FullName = user.FullName,
            Role = roles.FirstOrDefault() ?? Roles.Student
        };
    }
}
