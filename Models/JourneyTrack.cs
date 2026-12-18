using System.ComponentModel.DataAnnotations;

namespace Gradey.Models;

/// <summary>A Gradey Journey: a map of study levels for one topic of a subject.</summary>
public class JourneyTrack : ClientRecord
{
    public int UserId { get; set; }
    public User? User { get; set; }

    public int? SubjectId { get; set; }
    public Subject? Subject { get; set; }

    [Required]
    [MaxLength(200)]
    public string Title { get; set; } = string.Empty;

    [Required]
    [MaxLength(200)]
    public string Topic { get; set; } = string.Empty;

    public int MapIndex { get; set; }

    /// <summary>The track the Journey page opens with.</summary>
    public bool IsActive { get; set; }

    public DateTime CreatedAt { get; set; }

    public List<StudyFile> Materials { get; set; } = [];
    public ICollection<JourneyLevel> Levels { get; set; } = new List<JourneyLevel>();
}
