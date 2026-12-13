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

    [Column("updated_at")]
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
