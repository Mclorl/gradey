using System.Text.Json;
using Gradey.Data;
using Gradey.Models;
using Gradey.Models.Dtos;

namespace Gradey.Tests.Support;

/// <summary>Ready-made students and progress, so each test only spells out what it is about.</summary>
public static class Sample
{
    public static async Task<User> StudentAsync(TestDatabase database, string username = "maria", DateTime? lastActive = null)
    {
        await using var db = database.Open();
        var user = new User
        {
            Username = username,
            Email = $"{username}@example.com",
            DisplayName = username,
            PasswordHash = "not a real hash",
            CreatedAt = new DateTime(2026, 12, 1, 0, 0, 0, DateTimeKind.Utc),
            LastActiveAt = lastActive ?? new DateTime(2026, 12, 18, 0, 0, 0, DateTimeKind.Utc),
        };
        db.Users.Add(user);
        await db.SaveChangesAsync();
        return user;
    }

    public static WorkspaceDto Workspace(params SubjectDto[] subjects) => new()
    {
        Profile = new ProfileDto { DisplayName = "Maria", ClassId = "mage" },
        Subjects = [.. subjects],
        QuestsDone = new QuestsDoneDto { Date = new DateOnly(2026, 12, 18) },
        Settings = Json("""{"semesterLabel":"1st Semester","schoolYear":"2026–2027","targetGoal":90,"timeZone":"Asia/Manila"}"""),
        LastActive = new DateTime(2026, 12, 18, 3, 0, 0, DateTimeKind.Utc),
    };

    /// <summary>A subject graded 70% on quizzes and 30% on an exam.</summary>
    public static SubjectDto Subject(string id = "s1", string name = "Applications Development", string code = "COMP 019") => new()
    {
        Id = id,
        Name = name,
        Code = code,
        Units = 3,
        Formula = FormulaKind.Minor,
        CreatedAt = new DateTime(2026, 12, 1, 0, 0, 0, DateTimeKind.Utc),
        Parts =
        [
            new GradePartDto
            {
                Id = "class-standing", Name = "Class Standing", Weight = 70,
                Categories = [new GradeCategoryDto { Id = "quiz", Name = "Quiz", Weight = 100 }],
            },
            new GradePartDto
            {
                Id = "exam", Name = "Exam", Weight = 30,
                Categories = [new GradeCategoryDto { Id = "examination", Name = "Examination", Weight = 100 }],
            },
        ],
    };

    public static ScoreDto Score(string id, decimal? score, decimal total, string label = "Quiz 1") =>
        new() { Id = id, Label = label, Score = score, Total = total };

    public static TodoDto Task(string id, string title, string? subjectId = null) => new()
    {
        Id = id,
        Title = title,
        SubjectId = subjectId,
        Deadline = new DateOnly(2026, 12, 20),
        Intensity = Intensity.Medium,
    };

    public static TrackDto Track(string id, string? subjectId) => new()
    {
        Id = id,
        SubjectId = subjectId,
        Title = "COMP 019 : APPLICATIONS DEVELOPMENT",
        Topic = "Entity Framework",
        CreatedAt = new DateTime(2026, 12, 2, 0, 0, 0, DateTimeKind.Utc),
        Levels =
        [
            new LevelDto { Id = "l1", Title = "Foundations", Task = "Write 5 key terms" },
            new LevelDto { Id = "l2", Title = "Mastery Check", Task = "Submit your final work" },
        ],
    };

    public static JsonElement Json(string json) => JsonDocument.Parse(json).RootElement.Clone();
}
