using Gradey.Models;

namespace Gradey.Services;

/// <summary>
/// Computes grades the way the Grades page does (ClientApp/src/lib/game.ts): every score counts from a base of 50,
/// and whatever is not graded yet is left out instead of counting as zero.
/// </summary>
public static class GradeCalculator
{
    private const double PresentValue = 100;
    private const double LateValue = 50;
    private const double AbsentValue = 0;

    public static double? SubjectGrade(Subject subject) =>
        Round(WeightedMean(subject.Parts.Select(p => (PartGrade(subject, p), (double)p.Weight))));

    /// <summary>Average of the subjects that have a grade, weighted by their units.</summary>
    public static double? OverallAverage(IEnumerable<Subject> subjects) =>
        Round(WeightedMean(subjects.Select(s => (SubjectGrade(s), s.Units == 0 ? 1 : (double)s.Units))));

    public static bool IsAttendance(GradeCategory category) =>
        category.Name.Contains("attend", StringComparison.OrdinalIgnoreCase);

    private static double? PartGrade(Subject subject, GradePart part) =>
        WeightedMean(part.Categories.Select(c => (CategoryGrade(subject, c), (double)c.Weight)));

    private static double? CategoryGrade(Subject subject, GradeCategory category) =>
        IsAttendance(category)
            ? AttendanceGrade(subject, category)
            : WeightedMean(category.Scores
                .Where(s => s.Score is not null && s.Total > 0)
                .Select(s => ((double?)OnBase50((double)s.Score!.Value, (double)s.Total), 1d)));

    private static double? AttendanceGrade(Subject subject, GradeCategory category)
    {
        if (subject.Attendance.Count == 0) return null;

        var total = subject.Attendance.Sum(a => a.Status switch
        {
            AttendanceStatus.Present => (double?)category.PresentValue ?? PresentValue,
            AttendanceStatus.Late => (double?)category.LateValue ?? LateValue,
            _ => (double?)category.AbsentValue ?? AbsentValue,
        });
        return OnBase50(total / subject.Attendance.Count, 100);
    }

    /// <summary>Zero earns 50% and a perfect score earns 100%.</summary>
    private static double OnBase50(double score, double total) => score / total * 50 + 50;

    private static double? WeightedMean(IEnumerable<(double? Grade, double Weight)> items)
    {
        var graded = items.Where(i => i.Grade is not null).ToList();
        var weights = graded.Sum(i => i.Weight);
        return weights > 0 ? graded.Sum(i => i.Grade!.Value * i.Weight) / weights : null;
    }

    private static double? Round(double? grade) =>
        grade is null ? null : Math.Round(grade.Value, 2, MidpointRounding.AwayFromZero);
}
