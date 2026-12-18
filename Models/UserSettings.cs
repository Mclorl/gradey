using System.ComponentModel.DataAnnotations;

namespace Gradey.Models;

public class UserSettings
{
    public int Id { get; set; }

    public int UserId { get; set; }
    public User? User { get; set; }

    /// <summary>The preferences from the Settings page, as the browser sends them.</summary>
    [Required]
    public string SettingsJson { get; set; } = "{}";

    public DateTime UpdatedAt { get; set; }
}
