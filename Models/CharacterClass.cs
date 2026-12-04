using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace Gradey.Models;

[Table("character_classes")]
public class CharacterClass
{
    [Key]
    [Column("id")]
    public int Id { get; set; }

    [Required]
    [MaxLength(40)]
    [Column("slug")]
    public string Slug { get; set; } = string.Empty;

    [Required]
    [MaxLength(60)]
    [Column("name")]
    public string Name { get; set; } = string.Empty;

    [Required]
    [MaxLength(160)]
    [Column("tagline")]
    public string Tagline { get; set; } = string.Empty;

    [Required]
    [MaxLength(255)]
    [Column("icon_path")]
    public string IconPath { get; set; } = string.Empty;

    [Required]
    [MaxLength(20)]
    [Column("accent_color")]
    public string AccentColor { get; set; } = "#F26514";

    [Column("display_order")]
    public int DisplayOrder { get; set; }

    public ICollection<User> Users { get; set; } = new List<User>();
}
