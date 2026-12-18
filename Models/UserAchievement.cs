using System.ComponentModel.DataAnnotations;

namespace Gradey.Models;

public class UserAchievement
{
    public int Id { get; set; }

    public int UserId { get; set; }
    public User? User { get; set; }

    [Required]
    [MaxLength(40)]
    public string Code { get; set; } = string.Empty;

    /// <summary>The student was already told about it.</summary>
    public bool IsSeen { get; set; }

    public bool IsClaimed { get; set; }

    /// <summary>Shown in the showcase on the student's profile.</summary>
    public bool IsPinned { get; set; }
}
