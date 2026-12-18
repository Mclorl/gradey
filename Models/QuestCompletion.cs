using System.ComponentModel.DataAnnotations;

namespace Gradey.Models;

public class QuestCompletion
{
    public int Id { get; set; }

    public int UserId { get; set; }
    public User? User { get; set; }

    public DateOnly Date { get; set; }

    [Required]
    [MaxLength(60)]
    public string QuestId { get; set; } = string.Empty;
}
