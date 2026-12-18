using System.ComponentModel.DataAnnotations;
using System.Text.Json;

namespace Gradey.Models.Dtos;

public class SaveSettingsRequest
{
    [MaxLength(60)]
    public string? DisplayName { get; set; }

    [MaxLength(40)]
    public string? UsernameHandle { get; set; }

    [EmailAddress]
    [MaxLength(180)]
    public string? Email { get; set; }

    [Required]
    public JsonElement Settings { get; set; }

    // Explicit preference columns. Values may also arrive inside Settings;
    // the controller validates and normalizes both sources.
    [MaxLength(10)]
    public string? Language { get; set; }

    [MaxLength(64)]
    public string? TimeZone { get; set; }

    public bool? StreakReminders { get; set; }
    public bool? NotifyDeadline { get; set; }
    public bool? NotifyExam { get; set; }
    public bool? NotifyAchievements { get; set; }
    public bool? NotifyLowGrade { get; set; }
    public bool? NotifyQuests { get; set; }
    public bool? AutoCalc { get; set; }
    public bool? EmailNotifications { get; set; }
}

public class ChangePasswordRequest
{
    [Required(ErrorMessage = "Current password is required.")]
    public string CurrentPassword { get; set; } = string.Empty;

    [Required(ErrorMessage = "New password is required.")]
    [MinLength(6, ErrorMessage = "New password must be at least 6 characters.")]
    public string NewPassword { get; set; } = string.Empty;

    [Required(ErrorMessage = "Please confirm your new password.")]
    public string ConfirmPassword { get; set; } = string.Empty;
}

public class ResetSemesterRequest
{
    [Required]
    public string ConfirmationText { get; set; } = string.Empty;

    [MaxLength(40)]
    public string? NewSemester { get; set; }

    [MaxLength(10)]
    public string? SchoolYearStart { get; set; }

    [MaxLength(10)]
    public string? SchoolYearEnd { get; set; }
}

public class DeleteAccountRequest
{
    [Required]
    public string ConfirmationText { get; set; } = string.Empty;

    public string? Password { get; set; }
}

public class RevokeSessionRequest
{
    public string? SessionId { get; set; }
}
