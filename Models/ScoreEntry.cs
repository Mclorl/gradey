using System.ComponentModel.DataAnnotations;
using Microsoft.EntityFrameworkCore;

namespace Gradey.Models;

public class ScoreEntry : ClientRecord
{
    public int GradeCategoryId { get; set; }
    public GradeCategory? GradeCategory { get; set; }

    [Required]
    [MaxLength(80)]
    public string Label { get; set; } = string.Empty;

    /// <summary>Null until the item is graded.</summary>
    [Precision(9, 2)]
    public decimal? Score { get; set; }

    [Precision(9, 2)]
    public decimal Total { get; set; }
}
