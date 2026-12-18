using System.ComponentModel.DataAnnotations;

namespace Gradey.Models;

/// <summary>A row the student creates in the browser and can reorder, edit or delete there.</summary>
public abstract class ClientRecord
{
    public int Id { get; set; }

    /// <summary>The id the browser gave this row. Only unique for one student.</summary>
    [Required]
    [MaxLength(40)]
    public string PublicId { get; set; } = string.Empty;

    /// <summary>Place in its list, starting at 0.</summary>
    public int Position { get; set; }
}
