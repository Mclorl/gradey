using System.ComponentModel.DataAnnotations;

namespace Gradey.Models.Dtos;

public class UpdateAccountRequest
{
    [Required(ErrorMessage = "Username is required.")]
    [RegularExpression(AccountRules.Username, ErrorMessage = AccountRules.UsernameMessage)]
    public string Username { get; set; } = string.Empty;

    [Required(ErrorMessage = "Email address is required.")]
    [EmailAddress(ErrorMessage = "Enter a valid email address.")]
    [MaxLength(180)]
    public string Email { get; set; } = string.Empty;
}

public class ChangePasswordRequest
{
    [Required(ErrorMessage = "Current password is required.")]
    public string CurrentPassword { get; set; } = string.Empty;

    [Required(ErrorMessage = "New password is required.")]
    [MinLength(6, ErrorMessage = "New password must be at least 6 characters.")]
    [MaxLength(100)]
    public string NewPassword { get; set; } = string.Empty;

    [Compare(nameof(NewPassword), ErrorMessage = "New password and confirmation do not match.")]
    public string ConfirmPassword { get; set; } = string.Empty;
}

public class DeleteAccountRequest
{
    [Required(ErrorMessage = "Enter your password to delete your account.")]
    public string Password { get; set; } = string.Empty;
}

public record SessionDto(Guid Id, string Device, string? IpAddress, DateTime SignedInAt, DateTime LastSeenAt, bool IsCurrent);
