using System.ComponentModel.DataAnnotations;
using System.Text.Json;

namespace Gradey.Models.Dtos;

/// <summary>An item that carries the id the browser gave it.</summary>
public interface IClientItem
{
    string Id { get; }
}

/// <summary>Everything a student sees after signing in. The browser edits this and sends it back.</summary>
public class WorkspaceDto
{
    public ProfileDto Profile { get; set; } = new();

    [Range(0, int.MaxValue)]
    public int Exp { get; set; }

    public List<ExpEntryDto> ExpLog { get; set; } = [];

    /// <summary>Subjects of the current semester. Archived semesters hold their own.</summary>
    public List<SubjectDto> Subjects { get; set; } = [];

    public List<SemesterDto> Semesters { get; set; } = [];
    public List<TodoDto> Todos { get; set; } = [];
    public List<TrackDto> Tracks { get; set; } = [];
    public string? ActiveTrackId { get; set; }
    public List<ActivityDto> Activity { get; set; } = [];

    /// <summary>Logged activities per day, such as "2026-12-18": 3.</summary>
    public Dictionary<DateOnly, int> Heatmap { get; set; } = [];

    /// <summary>Account ids. Filled in by the server only; friend requests have their own endpoints.</summary>
    public List<string> Friends { get; set; } = [];
    public List<string> Incoming { get; set; } = [];
    public List<string> Outgoing { get; set; } = [];

    public QuestsDoneDto QuestsDone { get; set; } = new();
    public List<string> ClaimedAchievements { get; set; } = [];

    /// <summary>Achievements and costumes the student was already told about.</summary>
    public List<string> SeenAchievementUnlocks { get; set; } = [];
    public List<string> SeenCosmetics { get; set; } = [];

    public JsonElement Settings { get; set; }

    /// <summary>When the browser made the newest change in here.</summary>
    public DateTime LastActive { get; set; }
}

public class ProfileDto
{
    [MaxLength(60, ErrorMessage = "Display name must be 60 characters or fewer.")]
    public string DisplayName { get; set; } = string.Empty;

    public string? ClassId { get; set; }

    [MaxLength(300, ErrorMessage = "Your bio must be 300 characters or fewer.")]
    public string Bio { get; set; } = string.Empty;

    [MaxLength(20)]
    public string CoverTheme { get; set; } = "meadow";

    public AvatarDto Avatar { get; set; } = new();

    /// <summary>Achievements pinned to the profile.</summary>
    public List<string> Showcase { get; set; } = [];
}

public class AvatarDto
{
    public int Hair { get; set; }
    public int Clothes { get; set; }
    public int Body { get; set; }
}

public class SemesterDto : IClientItem
{
    [Required, MaxLength(40)]
    public string Id { get; set; } = string.Empty;

    [Required(ErrorMessage = "Enter a semester name.")]
    [MaxLength(80, ErrorMessage = "Semester names must be 80 characters or fewer.")]
    public string Label { get; set; } = string.Empty;

    public List<SubjectDto> Subjects { get; set; } = [];
}

public class SubjectDto : IClientItem
{
    [Required, MaxLength(40)]
    public string Id { get; set; } = string.Empty;

    [Required(ErrorMessage = "Enter a subject name.")]
    [MaxLength(120, ErrorMessage = "Subject names must be 120 characters or fewer.")]
    public string Name { get; set; } = string.Empty;

    [MaxLength(30, ErrorMessage = "Course codes must be 30 characters or fewer.")]
    public string Code { get; set; } = string.Empty;

    [Range(0d, 10d, ErrorMessage = "Units must be between 0 and 10.")]
    public decimal Units { get; set; }

    public FormulaKind Formula { get; set; }
    public List<GradePartDto> Parts { get; set; } = [];

    [Range(0d, 100d, ErrorMessage = "A target grade must be between 0 and 100.")]
    public decimal? Goal { get; set; }

    public List<AttendanceDto> Attendance { get; set; } = [];
    public DateTime CreatedAt { get; set; }
}

public class GradePartDto : IClientItem
{
    [Required, MaxLength(40)]
    public string Id { get; set; } = string.Empty;

    [Required(ErrorMessage = "Name every part of the grade.")]
    [MaxLength(60, ErrorMessage = "Names in a grading formula must be 60 characters or fewer.")]
    public string Name { get; set; } = string.Empty;

    [Range(0d, 100d, ErrorMessage = "A weight must be between 0% and 100%.")]
    public decimal Weight { get; set; }

    public List<GradeCategoryDto> Categories { get; set; } = [];
}

public class GradeCategoryDto : IClientItem
{
    [Required, MaxLength(40)]
    public string Id { get; set; } = string.Empty;

    [Required(ErrorMessage = "Name every requirement.")]
    [MaxLength(60, ErrorMessage = "Names in a grading formula must be 60 characters or fewer.")]
    public string Name { get; set; } = string.Empty;

    [Range(0d, 100d, ErrorMessage = "A weight must be between 0% and 100%.")]
    public decimal Weight { get; set; }

    public List<ScoreDto> Scores { get; set; } = [];
    public AttendanceWeightsDto? AttendanceWeights { get; set; }
}

public class AttendanceWeightsDto
{
    [Range(0d, 100d)]
    public decimal Present { get; set; }

    [Range(0d, 100d)]
    public decimal Late { get; set; }

    [Range(0d, 100d)]
    public decimal Absent { get; set; }
}

public class ScoreDto : IClientItem
{
    [Required, MaxLength(40)]
    public string Id { get; set; } = string.Empty;

    [Required(ErrorMessage = "Name every score.")]
    [MaxLength(80, ErrorMessage = "Score names must be 80 characters or fewer.")]
    public string Label { get; set; } = string.Empty;

    [Range(0d, 1_000_000d, ErrorMessage = "A score can't be negative.")]
    public decimal? Score { get; set; }

    [Range(0d, 1_000_000d, ErrorMessage = "A total can't be negative.")]
    public decimal Total { get; set; }
}

public class AttendanceDto
{
    public DateOnly Date { get; set; }
    public AttendanceStatus Status { get; set; }
}

public class TodoDto : IClientItem
{
    [Required, MaxLength(40)]
    public string Id { get; set; } = string.Empty;

    [Required(ErrorMessage = "Enter a task name.")]
    [MaxLength(200, ErrorMessage = "Task names must be 200 characters or fewer.")]
    public string Title { get; set; } = string.Empty;

    public string? SubjectId { get; set; }
    public DateOnly Deadline { get; set; }
    public Intensity Intensity { get; set; }
    public bool Done { get; set; }
    public DateTime? CompletedAt { get; set; }
}

public class TrackDto : IClientItem
{
    [Required, MaxLength(40)]
    public string Id { get; set; } = string.Empty;

    public string? SubjectId { get; set; }

    [Required(ErrorMessage = "Enter a track title.")]
    [MaxLength(200, ErrorMessage = "Track titles must be 200 characters or fewer.")]
    public string Title { get; set; } = string.Empty;

    [MaxLength(200, ErrorMessage = "Topics must be 200 characters or fewer.")]
    public string Topic { get; set; } = string.Empty;

    public int MapIndex { get; set; }
    public List<LevelDto> Levels { get; set; } = [];
    public List<StudyFile> Materials { get; set; } = [];
    public DateTime CreatedAt { get; set; }
}

public class LevelDto : IClientItem
{
    [Required, MaxLength(40)]
    public string Id { get; set; } = string.Empty;

    [Required(ErrorMessage = "Enter a level title.")]
    [MaxLength(200, ErrorMessage = "Level titles must be 200 characters or fewer.")]
    public string Title { get; set; } = string.Empty;

    [MaxLength(400, ErrorMessage = "Level tasks must be 400 characters or fewer.")]
    public string Task { get; set; } = string.Empty;

    public bool Done { get; set; }
    public DateTime? CompletedAt { get; set; }
    public List<StudyFile> Files { get; set; } = [];
    public List<string>? Sources { get; set; }
    public string? WrittenWork { get; set; }
}

public class ActivityDto : IClientItem
{
    [Required, MaxLength(40)]
    public string Id { get; set; } = string.Empty;

    public DateTime Date { get; set; }
    public string Text { get; set; } = string.Empty;
    public ActivityKind Kind { get; set; }
}

public class ExpEntryDto
{
    public DateTime Date { get; set; }
    public int Amount { get; set; }
    public string Reason { get; set; } = string.Empty;
}

public class QuestsDoneDto
{
    public DateOnly Date { get; set; }
    public List<string> Ids { get; set; } = [];
}
