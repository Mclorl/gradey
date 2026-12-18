using System.ComponentModel.DataAnnotations;

namespace Gradey.Models;

public class ActivityEntry
{
    public int Id { get; set; }

    [Required]
    [MaxLength(40)]
    public string PublicId { get; set; } = string.Empty;

    public int UserId { get; set; }
    public User? User { get; set; }

    public DateTime OccurredAt { get; set; }

    [MaxLength(400)]
    public string Text { get; set; } = string.Empty;

    public ActivityKind Kind { get; set; }
}
