using System.ComponentModel.DataAnnotations;
using Microsoft.EntityFrameworkCore;

namespace Gradey.Models;

/// <summary>A requirement inside a part of the formula, such as Quiz at 35% of Class Standing.</summary>
public class GradeCategory : ClientRecord
{
    public int GradePartId { get; set; }
    public GradePart? GradePart { get; set; }

    [Required]
    [MaxLength(60)]
    public string Name { get; set; } = string.Empty;

    [Precision(5, 2)]
    public decimal Weight { get; set; }

    /// <summary>What each logged class is worth out of 100. Null uses 100, 50 and 0.</summary>
    [Precision(5, 2)]
    public decimal? PresentValue { get; set; }

    [Precision(5, 2)]
    public decimal? LateValue { get; set; }

    [Precision(5, 2)]
    public decimal? AbsentValue { get; set; }

    public ICollection<ScoreEntry> Scores { get; set; } = new List<ScoreEntry>();
}
