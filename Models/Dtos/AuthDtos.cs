using System.ComponentModel.DataAnnotations;

namespace Gradey.Models.Dtos;

public class RegisterRequest
{
    [Required(ErrorMessage = "Username is required.")]
    [RegularExpression(AccountRules.Username, ErrorMessage = AccountRules.UsernameMessage)]
    public string Username { get; set; } = string.Empty;

    [Required(ErrorMessage = "Email address is required.")]
    [EmailAddress(ErrorMessage = "Enter a valid email address.")]
    [MaxLength(180)]
    public string Email { get; set; } = string.Empty;

    [Required(ErrorMessage = "Password is required.")]
    [MinLength(6, ErrorMessage = "Password must be at least 6 characters.")]
    [MaxLength(100)]
    public string Password { get; set; } = string.Empty;
}

public class LoginRequest
{
    /// <summary>The account's email address or username.</summary>
    [Required(ErrorMessage = "Username or email is required.")]
    [MaxLength(180)]
    public string Email { get; set; } = string.Empty;

    [Required(ErrorMessage = "Password is required.")]
    public string Password { get; set; } = string.Empty;
}

/// <summary>The signed-in student's own account details.</summary>
public record AccountDto(string Id, string Username, string Email, DateTime CreatedAt)
{
    public static AccountDto From(User user) => new(user.Id.ToString(), user.Username, user.Email, user.CreatedAt);
}

public static class AccountRules
{
    public const string Username = "^[a-zA-Z0-9_.]{3,20}$";
    public const string UsernameMessage = "Username must be 3–20 letters, numbers, dots or underscores.";
}
