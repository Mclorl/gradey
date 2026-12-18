using System.ComponentModel.DataAnnotations;

namespace Gradey.Models;

public class ExpEntry
{
    public int Id { get; set; }

    public int UserId { get; set; }
    public User? User { get; set; }

    public DateTime EarnedAt { get; set; }
    public int Amount { get; set; }

    [MaxLength(300)]
    public string Reason { get; set; } = string.Empty;
}
