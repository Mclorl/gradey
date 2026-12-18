namespace Gradey.Models;

/// <summary>How many study activities a student logged on one day. Consecutive days make a streak.</summary>
public class StudyDay
{
    public int Id { get; set; }

    public int UserId { get; set; }
    public User? User { get; set; }

    public DateOnly Date { get; set; }
    public int Activities { get; set; }
}
