using System.ComponentModel.DataAnnotations;

namespace Gradey.Models;

public class Semester : ClientRecord
{
    public int UserId { get; set; }
    public User? User { get; set; }

    /// <summary>Name and school year, such as "1st Semester · 2026–2027".</summary>
    [Required]
    [MaxLength(80)]
    public string Label { get; set; } = string.Empty;

    /// <summary>False once the student starts the next semester and this one is archived.</summary>
    public bool IsCurrent { get; set; }

    public ICollection<Subject> Subjects { get; set; } = new List<Subject>();
}
