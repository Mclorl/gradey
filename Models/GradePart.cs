using System.ComponentModel.DataAnnotations;
using Microsoft.EntityFrameworkCore;

namespace Gradey.Models;

/// <summary>One term of a subject's grading formula, such as Class Standing at 70%.</summary>
public class GradePart : ClientRecord
{
    public int SubjectId { get; set; }
    public Subject? Subject { get; set; }

    [Required]
    [MaxLength(60)]
    public string Name { get; set; } = string.Empty;

    [Precision(5, 2)]
    public decimal Weight { get; set; }

    public ICollection<GradeCategory> Categories { get; set; } = new List<GradeCategory>();
}
