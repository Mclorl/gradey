using System.ComponentModel.DataAnnotations;

namespace Gradey.Models;

public class JourneyLevel : ClientRecord
{
    public int JourneyTrackId { get; set; }
    public JourneyTrack? JourneyTrack { get; set; }

    [Required]
    [MaxLength(200)]
    public string Title { get; set; } = string.Empty;

    [MaxLength(400)]
    public string Task { get; set; } = string.Empty;

    public bool IsDone { get; set; }
    public DateTime? CompletedAt { get; set; }
    public string? WrittenWork { get; set; }
    public List<string> Sources { get; set; } = [];
    public List<StudyFile> Files { get; set; } = [];
}
