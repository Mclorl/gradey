using System.ComponentModel.DataAnnotations;

namespace Gradey.Models;

/// <summary>One signed-in browser. Deleting the row signs that browser out.</summary>
public class UserSession
{
    public Guid Id { get; set; }

    public int UserId { get; set; }
    public User? User { get; set; }

    [Required]
    [MaxLength(80)]
    public string Device { get; set; } = string.Empty;

    [MaxLength(45)]
    public string? IpAddress { get; set; }

    public DateTime CreatedAt { get; set; }
    public DateTime LastSeenAt { get; set; }
}
