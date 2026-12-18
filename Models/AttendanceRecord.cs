namespace Gradey.Models;

public class AttendanceRecord
{
    public int Id { get; set; }

    public int SubjectId { get; set; }
    public Subject? Subject { get; set; }

    public DateOnly Date { get; set; }
    public AttendanceStatus Status { get; set; }
}
