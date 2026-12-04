using System.ComponentModel.DataAnnotations;

namespace Gradey.Models.Dtos;

public class RegisterRequest
{
    [Required(ErrorMessage = "Email address is required.")]
    [EmailAddress(ErrorMessage = "Please enter a valid email address.")]
    [MaxLength(180)]
    public string Email { get; set; } = string.Empty;

    [Required(ErrorMessage = "Password is required.")]
    [MinLength(6, ErrorMessage = "Password must be at least 6 characters.")]
    [MaxLength(100)]
    public string Password { get; set; } = string.Empty;

    [MaxLength(100)]
    public string? ConfirmPassword { get; set; }
}

public class LoginRequest
{
    [Required(ErrorMessage = "Email address is required.")]
    [EmailAddress(ErrorMessage = "Please enter a valid email address.")]
    public string Email { get; set; } = string.Empty;

    [Required(ErrorMessage = "Password is required.")]
    public string Password { get; set; } = string.Empty;
}

public class ClassSelectionRequest
{
    [Required(ErrorMessage = "Please enter a nickname.")]
    [MinLength(2, ErrorMessage = "Nickname must be at least 2 characters.")]
    [MaxLength(60, ErrorMessage = "Nickname must be 60 characters or fewer.")]
    public string Nickname { get; set; } = string.Empty;

    [Required(ErrorMessage = "Please choose a class.")]
    public string ClassSlug { get; set; } = string.Empty;
}
