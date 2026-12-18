using System.Text.Json;
using Gradey.Models;
using Gradey.Models.Dtos;

namespace Gradey.Services;

/// <summary>Copies values between the database rows and the JSON the browser works with.</summary>
public static class WorkspaceMapper
{
    private const int MaxReason = 300;
    private const int MaxActivity = 400;

    // ---------- Database to browser ----------

    public static WorkspaceDto ToDto(User user)
    {
        var current = user.Semesters.FirstOrDefault(s => s.IsCurrent);
        var questDay = user.QuestCompletions.Select(q => q.Date).DefaultIfEmpty().Max();
        return new WorkspaceDto
        {
            Profile = new ProfileDto
            {
                DisplayName = user.DisplayName,
                ClassId = user.CharacterClass?.Slug,
                Bio = user.Bio,
                CoverTheme = user.CoverTheme,
                Avatar = Avatar(user),
                Showcase = [.. user.Achievements.Where(a => a.IsPinned).Select(a => a.Code)],
            },
            Exp = user.Xp,
            Subjects = [.. (current?.Subjects ?? []).OrderBy(s => s.Position).Select(ToDto)],
            Semesters = [.. user.Semesters.Where(s => !s.IsCurrent).OrderBy(s => s.Position).Select(s => new SemesterDto
            {
                Id = s.PublicId,
                Label = s.Label,
                Subjects = [.. s.Subjects.OrderBy(x => x.Position).Select(ToDto)],
            })],
            Todos = [.. user.Tasks.OrderBy(t => t.Position).Select(t => ToDto(t, PublicSubjectId(user, t.SubjectId)))],
            Tracks = [.. user.Tracks.OrderBy(t => t.Position).Select(t => ToDto(t, PublicSubjectId(user, t.SubjectId)))],
            ActiveTrackId = user.Tracks.FirstOrDefault(t => t.IsActive)?.PublicId,
            Heatmap = user.StudyDays.ToDictionary(d => d.Date, d => d.Activities),
            QuestsDone = new QuestsDoneDto { Date = questDay, Ids = [.. user.QuestCompletions.Where(q => q.Date == questDay).Select(q => q.QuestId)] },
            ClaimedAchievements = [.. user.Achievements.Where(a => a.IsClaimed).Select(a => a.Code)],
            SeenAchievementUnlocks = [.. user.Achievements.Where(a => a.IsSeen).Select(a => a.Code)],
            SeenCosmetics = user.SeenCosmetics,
            Settings = JsonSerializer.Deserialize<JsonElement>(user.Settings?.SettingsJson ?? "{}"),
            LastActive = user.ProgressSavedAt ?? user.CreatedAt,
        };
    }

    public static ActivityDto ToDto(ActivityEntry entry) =>
        new() { Id = entry.PublicId, Date = entry.OccurredAt, Text = entry.Text, Kind = entry.Kind };

    public static ExpEntryDto ToDto(ExpEntry entry) =>
        new() { Date = entry.EarnedAt, Amount = entry.Amount, Reason = entry.Reason };

    public static AvatarDto Avatar(User user) => new() { Hair = user.AvatarHair, Clothes = user.AvatarClothes, Body = user.AvatarBody };

    private static string? PublicSubjectId(User user, int? subjectId) =>
        subjectId is null ? null : user.Semesters.SelectMany(s => s.Subjects).FirstOrDefault(s => s.Id == subjectId)?.PublicId;

    private static SubjectDto ToDto(Subject subject) => new()
    {
        Id = subject.PublicId,
        Name = subject.Name,
        Code = subject.Code,
        Units = subject.Units,
        Formula = subject.Formula,
        Goal = subject.TargetGrade,
        CreatedAt = subject.CreatedAt,
        Attendance = [.. subject.Attendance.OrderBy(a => a.Date).Select(a => new AttendanceDto { Date = a.Date, Status = a.Status })],
        Parts = [.. subject.Parts.OrderBy(p => p.Position).Select(p => new GradePartDto
        {
            Id = p.PublicId,
            Name = p.Name,
            Weight = p.Weight,
            Categories = [.. p.Categories.OrderBy(c => c.Position).Select(ToDto)],
        })],
    };

    private static GradeCategoryDto ToDto(GradeCategory category) => new()
    {
        Id = category.PublicId,
        Name = category.Name,
        Weight = category.Weight,
        AttendanceWeights = category is { PresentValue: { } present, LateValue: { } late, AbsentValue: { } absent }
            ? new AttendanceWeightsDto { Present = present, Late = late, Absent = absent }
            : null,
        Scores = [.. category.Scores.OrderBy(s => s.Position).Select(s => new ScoreDto { Id = s.PublicId, Label = s.Label, Score = s.Score, Total = s.Total })],
    };

    private static TodoDto ToDto(TodoTask task, string? subjectId) => new()
    {
        Id = task.PublicId,
        Title = task.Title,
        SubjectId = subjectId,
        Deadline = task.Deadline,
        Intensity = task.Intensity,
        Done = task.IsDone,
        CompletedAt = task.CompletedAt,
    };

    private static TrackDto ToDto(JourneyTrack track, string? subjectId) => new()
    {
        Id = track.PublicId,
        SubjectId = subjectId,
        Title = track.Title,
        Topic = track.Topic,
        MapIndex = track.MapIndex,
        CreatedAt = track.CreatedAt,
        Materials = track.Materials,
        Levels = [.. track.Levels.OrderBy(l => l.Position).Select(l => new LevelDto
        {
            Id = l.PublicId,
            Title = l.Title,
            Task = l.Task,
            Done = l.IsDone,
            CompletedAt = l.CompletedAt,
            WrittenWork = l.WrittenWork,
            Sources = l.Sources,
            Files = l.Files,
        })],
    };

    // ---------- Browser to database ----------

    public static void Apply(ProfileDto dto, User user)
    {
        if (!string.IsNullOrWhiteSpace(dto.DisplayName)) user.DisplayName = dto.DisplayName.Trim();
        user.Bio = dto.Bio;
        user.CoverTheme = dto.CoverTheme;
        user.AvatarHair = dto.Avatar.Hair;
        user.AvatarClothes = dto.Avatar.Clothes;
        user.AvatarBody = dto.Avatar.Body;
    }

    public static void Apply(SubjectDto dto, Subject subject)
    {
        subject.Name = dto.Name;
        subject.Code = dto.Code;
        subject.Units = Round(dto.Units);
        subject.Formula = dto.Formula;
        subject.TargetGrade = Round(dto.Goal);
        subject.CreatedAt = dto.CreatedAt;
    }

    public static void Apply(GradePartDto dto, GradePart part)
    {
        part.Name = dto.Name;
        part.Weight = Round(dto.Weight);
    }

    public static void Apply(GradeCategoryDto dto, GradeCategory category)
    {
        category.Name = dto.Name;
        category.Weight = Round(dto.Weight);
        category.PresentValue = Round(dto.AttendanceWeights?.Present);
        category.LateValue = Round(dto.AttendanceWeights?.Late);
        category.AbsentValue = Round(dto.AttendanceWeights?.Absent);
    }

    public static void Apply(ScoreDto dto, ScoreEntry score)
    {
        score.Label = dto.Label;
        score.Score = Round(dto.Score);
        score.Total = Round(dto.Total);
    }

    public static void Apply(TodoDto dto, TodoTask task)
    {
        task.Title = dto.Title;
        task.Deadline = dto.Deadline;
        task.Intensity = dto.Intensity;
        task.IsDone = dto.Done;
        task.CompletedAt = dto.CompletedAt;
    }

    public static void Apply(TrackDto dto, JourneyTrack track)
    {
        track.Title = dto.Title;
        track.Topic = dto.Topic;
        track.MapIndex = dto.MapIndex;
        track.CreatedAt = dto.CreatedAt;
        track.Materials = dto.Materials;
    }

    public static void Apply(LevelDto dto, JourneyLevel level)
    {
        level.Title = dto.Title;
        level.Task = dto.Task;
        level.IsDone = dto.Done;
        level.CompletedAt = dto.CompletedAt;
        level.WrittenWork = dto.WrittenWork;
        level.Sources = dto.Sources ?? [];
        level.Files = dto.Files;
    }

    public static ActivityEntry ToEntity(ActivityDto dto) =>
        new() { PublicId = dto.Id, OccurredAt = dto.Date, Text = Clip(dto.Text, MaxActivity), Kind = dto.Kind };

    public static ExpEntry ToEntity(ExpEntryDto dto) =>
        new() { EarnedAt = dto.Date, Amount = dto.Amount, Reason = Clip(dto.Reason, MaxReason) };

    /// <summary>SQL Server cuts off extra decimals instead of rounding them.</summary>
    private static decimal Round(decimal value) => Math.Round(value, 2, MidpointRounding.AwayFromZero);

    private static decimal? Round(decimal? value) => value is null ? null : Round(value.Value);

    private static string Clip(string text, int length) => text.Length <= length ? text : text[..length];
}
