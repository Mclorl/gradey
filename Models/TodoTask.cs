using System.ComponentModel.DataAnnotations;

namespace Gradey.Models;

public class TodoTask : ClientRecord
{
    public int UserId { get; set; }
    public User? User { get; set; }

    /// <summary>Null for a personal task.</summary>
    public int? SubjectId { get; set; }
    public Subject? Subject { get; set; }

    [Required]
    [MaxLength(200)]
    public string Title { get; set; } = string.Empty;

    public DateOnly Deadline { get; set; }
    public Intensity Intensity { get; set; }
    public bool IsDone { get; set; }
    public DateTime? CompletedAt { get; set; }
}
