using Gradey.Models;
using Gradey.Services;

namespace Gradey.Tests.Services;

[TestFixture]
public class GradeCalculatorTests
{
    [TestCase(40, 50, 90)]
    [TestCase(0, 50, 50)]
    [TestCase(50, 50, 100)]
    [TestCase(17, 20, 92.5)]
    [TestCase(1, 3, 66.67)]
    public void SubjectGrade_counts_every_score_from_a_base_of_50(double score, double total, double expected)
    {
        // Arrange
        var subject = SubjectWith(Part(100, Category("Quiz", 100, (score, total))));

        // Act
        var grade = GradeCalculator.SubjectGrade(subject);

        // Assert
        Assert.That(grade, Is.EqualTo(expected));
    }

    [Test]
    public void SubjectGrade_adds_up_the_parts_by_weight()
    {
        // Arrange: 40/50 is 90 and 30/50 is 80.
        var subject = SubjectWith(
            Part(70, Category("Quiz", 100, (40, 50))),
            Part(30, Category("Examination", 100, (30, 50))));

        // Act
        var grade = GradeCalculator.SubjectGrade(subject);

        // Assert
        Assert.That(grade, Is.EqualTo(87)); // 90 × 0.70 + 80 × 0.30
    }

    [Test]
    public void SubjectGrade_skips_work_that_is_not_graded_yet()
    {
        // Arrange
        var subject = SubjectWith(
            Part(70, Category("Quiz", 60, (40, 50), (null, 50)), Category("Activities", 40)),
            Part(30, Category("Examination", 100, (null, 100))));

        // Act
        var grade = GradeCalculator.SubjectGrade(subject);

        // Assert
        Assert.That(grade, Is.EqualTo(90));
    }

    [Test]
    public void SubjectGrade_is_null_when_nothing_is_graded()
    {
        // Arrange
        var subject = SubjectWith(Part(100, Category("Quiz", 100, (null, 20))));

        // Act
        var grade = GradeCalculator.SubjectGrade(subject);

        // Assert
        Assert.That(grade, Is.Null);
    }

    [Test]
    public void SubjectGrade_ignores_a_score_with_a_total_of_zero()
    {
        // Arrange
        var subject = SubjectWith(Part(100, Category("Quiz", 100, (5, 0), (40, 50))));

        // Act
        var grade = GradeCalculator.SubjectGrade(subject);

        // Assert
        Assert.That(grade, Is.EqualTo(90));
    }

    [Test]
    public void Attendance_counts_present_late_and_absent_classes()
    {
        // Arrange: (100 + 50 + 0) / 3 = 50, which is 75 from a base of 50.
        var subject = SubjectWith(Part(100, Category("Attendance", 100)));
        Attend(subject, AttendanceStatus.Present, AttendanceStatus.Late, AttendanceStatus.Absent);

        // Act
        var grade = GradeCalculator.SubjectGrade(subject);

        // Assert
        Assert.That(grade, Is.EqualTo(75));
    }

    [Test]
    public void Attendance_uses_the_values_the_student_set()
    {
        // Arrange: a late class is worth 80 here.
        var attendance = Category("Attendance", 100);
        (attendance.PresentValue, attendance.LateValue, attendance.AbsentValue) = (100, 80, 0);
        var subject = SubjectWith(Part(100, attendance));
        Attend(subject, AttendanceStatus.Late);

        // Act
        var grade = GradeCalculator.SubjectGrade(subject);

        // Assert
        Assert.That(grade, Is.EqualTo(90));
    }

    [Test]
    public void OverallAverage_weighs_subjects_by_units()
    {
        // Arrange
        var three = SubjectWith(Part(100, Category("Quiz", 100, (40, 50)))); // 90
        three.Units = 3;
        var one = SubjectWith(Part(100, Category("Quiz", 100, (20, 50)))); // 70
        one.Units = 1;

        // Act
        var average = GradeCalculator.OverallAverage([three, one]);

        // Assert
        Assert.That(average, Is.EqualTo(85));
    }

    [Test]
    public void OverallAverage_leaves_out_subjects_without_a_grade()
    {
        // Arrange
        var graded = SubjectWith(Part(100, Category("Quiz", 100, (40, 50))));
        var ungraded = SubjectWith(Part(100, Category("Quiz", 100)));

        // Act
        var average = GradeCalculator.OverallAverage([graded, ungraded]);

        // Assert
        Assert.That(average, Is.EqualTo(90));
    }

    [Test]
    public void OverallAverage_is_null_without_subjects()
    {
        // Act
        var average = GradeCalculator.OverallAverage([]);

        // Assert
        Assert.That(average, Is.Null);
    }

    private static Subject SubjectWith(params GradePart[] parts) => new() { Name = "Subject", Units = 3, Parts = [.. parts] };

    private static GradePart Part(decimal weight, params GradeCategory[] categories) =>
        new() { Name = "Part", Weight = weight, Categories = [.. categories] };

    private static GradeCategory Category(string name, decimal weight, params (double? Score, double Total)[] scores) => new()
    {
        Name = name,
        Weight = weight,
        Scores = [.. scores.Select(s => new ScoreEntry { Score = (decimal?)s.Score, Total = (decimal)s.Total })],
    };

    private static void Attend(Subject subject, params AttendanceStatus[] classes)
    {
        foreach (var (status, day) in classes.Select((status, i) => (status, i + 1)))
        {
            subject.Attendance.Add(new AttendanceRecord { Date = new DateOnly(2026, 12, day), Status = status });
        }
    }
}
