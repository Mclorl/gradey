using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace Gradey.Models;

[Table("users")]
public class User
{
    [Key]
    [Column("id")]
    public int Id { get; set; }

    [Required]
    [EmailAddress]
    [MaxLength(180)]
    [Column("email")]
    public string Email { get; set; } = string.Empty;

    [Required]
    [MaxLength(255)]
    [Column("password_hash")]
    public string PasswordHash { get; set; } = string.Empty;

    [MaxLength(60)]
    [Column("nickname")]
    public string? Nickname { get; set; }

    [Column("character_class_id")]
    public int? CharacterClassId { get; set; }

    [ForeignKey(nameof(CharacterClassId))]
    public CharacterClass? CharacterClass { get; set; }

    [Column("xp")]
    public int Xp { get; set; } = 0;

    [Column("level")]
    public int Level { get; set; } = 1;

    [Column("overall_grade", TypeName = "decimal(5,2)")]
    public decimal OverallGrade { get; set; } = 89.20m;

    [Column("created_at")]
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    [Column("updated_at")]
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
