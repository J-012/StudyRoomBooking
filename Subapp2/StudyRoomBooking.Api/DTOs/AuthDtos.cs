using System.ComponentModel.DataAnnotations;

namespace StudyRoomBooking.Api.DTOs;


public class RegisterDto
{
    [Display(Name = "Username")]
    [StringLength(50, MinimumLength = 3)]
    public string? UserId { get; set; }

    [Required]
    [StringLength(50, MinimumLength = 3)]
    public string FullName { get; set; } = string.Empty;

    [StringLength(20)]
    public string? StudentNumber { get; set; }

    [Required]
    [StringLength(50)]
    [EmailAddress]
    public string Email { get; set; } = string.Empty;

    [Required]
    [MinLength(8)]
    public string Password { get; set; } = string.Empty;
}

public class LoginDto
{
    [Display(Name = "Username")]
    [StringLength(50)]
    public string? UserId { get; set; }

    [EmailAddress]
    public string? Email { get; set; }

    [Required]
    public string Password { get; set; } = string.Empty;
}

// Returned after register and login. The client stores the token and
public class AuthResponseDto
{
    public string Token { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string UserId { get; set; } = string.Empty;
    public string FullName { get; set; } = string.Empty;
    public string Role { get; set; } = string.Empty;
}
