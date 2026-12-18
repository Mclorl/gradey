using System.ComponentModel.DataAnnotations;

namespace Gradey.Models;

public class CharacterClass
{
    public int Id { get; set; }

    [Required]
    [MaxLength(40)]
    public string Slug { get; set; } = string.Empty;

    [Required]
    [MaxLength(60)]
    public string Name { get; set; } = string.Empty;

    [Required]
    [MaxLength(160)]
    public string Tagline { get; set; } = string.Empty;

    public ICollection<User> Users { get; set; } = new List<User>();
}
