using System.ComponentModel.DataAnnotations;
using Microsoft.EntityFrameworkCore;

namespace Gradey.Models;

public class User
{
    public int Id { get; set; }

    [Required]
    [EmailAddress]
    [MaxLength(180)]
    public string Email { get; set; } = string.Empty;

    [Required]
    [MaxLength(20)]
    public string Username { get; set; } = string.Empty;

    [Required]
    [MaxLength(255)]
    public string PasswordHash { get; set; } = string.Empty;

    [Required]
    [MaxLength(60)]
    public string DisplayName { get; set; } = string.Empty;

    [MaxLength(300)]
    public string Bio { get; set; } = string.Empty;

    [Required]
    [MaxLength(20)]
    public string CoverTheme { get; set; } = "meadow";

    public int AvatarHair { get; set; }
    public int AvatarClothes { get; set; }
    public int AvatarBody { get; set; }

    /// <summary>Unlocked costumes the student was already shown, such as "hair:4".</summary>
    public List<string> SeenCosmetics { get; set; } = [];

    public int? CharacterClassId { get; set; }
    public CharacterClass? CharacterClass { get; set; }

    public int Xp { get; set; }
    public int Level { get; set; }

    /// <summary>Average of the current semester, or null while nothing is graded.</summary>
    [Precision(5, 2)]
    public decimal? OverallGrade { get; set; }

    public DateTime CreatedAt { get; set; }
    public DateTime LastActiveAt { get; set; }

    /// <summary>When the student's browser made the newest change that is saved here.</summary>
    public DateTime? ProgressSavedAt { get; set; }

    /// <summary>Changes on every save, so two saves at the same time can't overwrite each other unnoticed.</summary>
    [ConcurrencyCheck]
    public Guid Version { get; set; } = Guid.NewGuid();

    public UserSettings? Settings { get; set; }
    public ICollection<UserSession> Sessions { get; set; } = new List<UserSession>();
    public ICollection<Semester> Semesters { get; set; } = new List<Semester>();
    public ICollection<TodoTask> Tasks { get; set; } = new List<TodoTask>();
    public ICollection<JourneyTrack> Tracks { get; set; } = new List<JourneyTrack>();
    public ICollection<ExpEntry> ExpEntries { get; set; } = new List<ExpEntry>();
    public ICollection<ActivityEntry> Activities { get; set; } = new List<ActivityEntry>();
    public ICollection<StudyDay> StudyDays { get; set; } = new List<StudyDay>();
    public ICollection<QuestCompletion> QuestCompletions { get; set; } = new List<QuestCompletion>();
    public ICollection<UserAchievement> Achievements { get; set; } = new List<UserAchievement>();
}
