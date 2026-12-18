using System.ComponentModel.DataAnnotations;

namespace Gradey.Models;

/// <summary>Details of an attached file, saved as JSON inside its track or level. The file itself stays on the student's device.</summary>
public record StudyFile
{
    [Required]
    [MaxLength(40)]
    public string Id { get; init; } = string.Empty;

    [Required]
    [MaxLength(260)]
    public string Name { get; init; } = string.Empty;

    /// <summary>A readable name the student gave the file.</summary>
    [MaxLength(80)]
    public string? Label { get; init; }

    public long Size { get; init; }

    [MaxLength(120)]
    public string Type { get; init; } = string.Empty;

    /// <summary>The content of a small file, when the browser could not store it on the device.</summary>
    public string? DataUrl { get; init; }

    public bool? Stored { get; init; }
    public DateTime AddedAt { get; init; }
}
