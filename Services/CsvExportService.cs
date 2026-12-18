using System.Globalization;
using System.Text;
using Gradey.Data;
using Gradey.Models;
using Microsoft.EntityFrameworkCore;

namespace Gradey.Services;

public interface ICsvExportService
{
    /// <summary>All academic records of one student, as CSV text.</summary>
    Task<string> BuildAsync(int userId, CancellationToken cancellation = default);
}

public class CsvExportService(ApplicationDbContext db, TimeProvider time) : ICsvExportService
{
    private const string NoGrade = "No grade yet";

    public async Task<string> BuildAsync(int userId, CancellationToken cancellation = default)
    {
        var user = await db.Users.AsNoTracking()
            .Include(u => u.CharacterClass)
            .Include(u => u.Settings)
            .Include(u => u.Semesters).ThenInclude(s => s.Subjects).ThenInclude(s => s.Attendance)
            .Include(u => u.Semesters).ThenInclude(s => s.Subjects).ThenInclude(s => s.Parts).ThenInclude(p => p.Categories).ThenInclude(c => c.Scores)
            .Include(u => u.Tasks)
            .Include(u => u.ExpEntries)
            .AsSplitQuery()
            .FirstAsync(u => u.Id == userId, cancellation);

        var preferences = UserPreferences.Parse(user.Settings?.SettingsJson);
        string Time(DateTime? utc) => utc is null ? string.Empty : preferences.ToLocalTime(utc.Value).ToString("yyyy-MM-dd HH:mm", CultureInfo.InvariantCulture);

        var subjects = user.Semesters.OrderByDescending(s => s.IsCurrent).ThenBy(s => s.Position)
            .SelectMany(semester => semester.Subjects.OrderBy(s => s.Position).Select(subject => (semester, subject)))
            .ToList();
        var csv = new CsvWriter();

        csv.Row("Gradey academic records");
        csv.Row("Exported at", $"{Time(time.GetUtcNow().UtcDateTime)} ({preferences.TimeZone})");
        csv.Row("Name", user.DisplayName);
        csv.Row("Username", user.Username);
        csv.Row("Email", user.Email);
        csv.Row("Class", user.CharacterClass?.Name);
        csv.Row("Level", user.Level);
        csv.Row("Total EXP", user.Xp);
        csv.Row("Average of the current semester", Grade((double?)user.OverallGrade));

        csv.Section("Subjects", "Semester", "Code", "Subject", "Units", "Formula", "Grade", "Target", "Status");
        foreach (var (semester, subject) in subjects)
        {
            var grade = GradeCalculator.SubjectGrade(subject);
            var target = (double)(subject.TargetGrade ?? preferences.TargetGoal);
            var status = grade is null ? NoGrade : grade >= target ? "On target" : "Below target";
            csv.Row(semester.Label, subject.Code, subject.Name, subject.Units, subject.Formula, Grade(grade), Grade(target), status);
        }

        csv.Section("Scores", "Semester", "Subject", "Part", "Requirement", "Item", "Score", "Total");
        foreach (var (semester, subject) in subjects)
        foreach (var part in subject.Parts.OrderBy(p => p.Position))
        foreach (var category in part.Categories.OrderBy(c => c.Position))
        foreach (var score in category.Scores.OrderBy(s => s.Position))
        {
            csv.Row(semester.Label, subject.Name, part.Name, category.Name, score.Label, score.Score, score.Total);
        }

        csv.Section("Attendance", "Semester", "Subject", "Date", "Status");
        foreach (var (semester, subject) in subjects)
        foreach (var record in subject.Attendance.OrderBy(a => a.Date))
        {
            csv.Row(semester.Label, subject.Name, record.Date, record.Status);
        }

        csv.Section("Tasks", "Task", "Subject", "Deadline", "Intensity", "Done", "Completed at");
        foreach (var task in user.Tasks.OrderBy(t => t.Deadline))
        {
            var subject = subjects.FirstOrDefault(s => s.subject.Id == task.SubjectId).subject;
            csv.Row(task.Title, subject?.Name ?? "Personal", task.Deadline, task.Intensity, task.IsDone ? "Yes" : "No", Time(task.CompletedAt));
        }

        csv.Section("EXP history", "Date", "Reason", "EXP");
        foreach (var entry in user.ExpEntries.OrderByDescending(e => e.EarnedAt))
        {
            csv.Row(Time(entry.EarnedAt), entry.Reason, entry.Amount);
        }

        return csv.ToString();
    }

    private static string Grade(double? grade) => grade?.ToString("F2", CultureInfo.InvariantCulture) ?? NoGrade;

    private sealed class CsvWriter
    {
        private readonly StringBuilder _text = new();

        public void Section(string title, params string[] columns)
        {
            _text.Append("\r\n");
            Row(title);
            Row([.. columns]);
        }

        public override string ToString() => _text.ToString();

        public void Row(params object?[] cells) => _text.AppendJoin(',', cells.Select(Cell)).Append("\r\n");

        private static string Cell(object? value)
        {
            var text = value switch
            {
                null => string.Empty,
                decimal number => number.ToString("0.##", CultureInfo.InvariantCulture),
                DateOnly date => date.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture),
                IFormattable other => other.ToString(null, CultureInfo.InvariantCulture),
                _ => value.ToString()!,
            };

            // Spreadsheets run text that starts like a formula. A leading apostrophe keeps it as text.
            if (value is string && text.Length > 0 && "=+-@\t\r".Contains(text[0])) text = $"'{text}";

            return text.AsSpan().IndexOfAny(",\"\r\n") >= 0 ? $"\"{text.Replace("\"", "\"\"")}\"" : text;
        }
    }
}
