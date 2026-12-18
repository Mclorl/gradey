using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace Gradey.Models;

[Table("user_settings")]
public class UserSettings
{
    [Key]
    [Column("id")]
    public int Id { get; set; }

    [Required]
    [Column("user_id")]
    public int UserId { get; set; }

    [ForeignKey(nameof(UserId))]
    public User? User { get; set; }

    [MaxLength(40)]
    [Column("username_handle")]
    public string? UsernameHandle { get; set; }

    [Required]
    [Column("settings_json", TypeName = "longtext")]
    public string SettingsJson { get; set; } = "{}";

    [MaxLength(10)]
    [Column("language")]
    public string Language { get; set; } = "en";

    [MaxLength(64)]
    [Column("time_zone")]
    public string TimeZone { get; set; } = "Asia/Manila";

    [Column("streak_reminders")]
    public bool StreakReminders { get; set; } = true;

    [Column("notify_deadline")]
    public bool NotifyDeadline { get; set; } = true;

    [Column("notify_exam")]
    public bool NotifyExam { get; set; } = true;

    [Column("notify_achievements")]
    public bool NotifyAchievements { get; set; } = true;

    [Column("notify_low_grade")]
    public bool NotifyLowGrade { get; set; } = true;

    [Column("notify_quests")]
    public bool NotifyQuests { get; set; } = true;

    [Column("auto_calc")]
    public bool AutoCalc { get; set; } = true;

    // Persisted for completeness, but always false until email delivery exists.
    [Column("email_notifications")]
    public bool EmailNotifications { get; set; } = false;

    [Column("updated_at")]
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
