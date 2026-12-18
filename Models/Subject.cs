using System.ComponentModel.DataAnnotations;
using Microsoft.EntityFrameworkCore;

namespace Gradey.Models;

public class Subject : ClientRecord
{
    public int SemesterId { get; set; }
    public Semester? Semester { get; set; }

    [Required]
    [MaxLength(120)]
    public string Name { get; set; } = string.Empty;

    [MaxLength(30)]
    public string Code { get; set; } = string.Empty;

    [Precision(4, 2)]
    public decimal Units { get; set; }

    public FormulaKind Formula { get; set; }

    /// <summary>Target grade for this subject, or null to use the semester's target.</summary>
    [Precision(5, 2)]
    public decimal? TargetGrade { get; set; }

    public DateTime CreatedAt { get; set; }

    public ICollection<GradePart> Parts { get; set; } = new List<GradePart>();
    public ICollection<AttendanceRecord> Attendance { get; set; } = new List<AttendanceRecord>();
}
