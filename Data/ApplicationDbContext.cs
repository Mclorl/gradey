using System.Text.Json;
using Gradey.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;

namespace Gradey.Data;

public class ApplicationDbContext(DbContextOptions<ApplicationDbContext> options) : DbContext(options)
{
    public DbSet<User> Users => Set<User>();
    public DbSet<CharacterClass> CharacterClasses => Set<CharacterClass>();
    public DbSet<UserSettings> UserSettings => Set<UserSettings>();
    public DbSet<UserSession> UserSessions => Set<UserSession>();
    public DbSet<Semester> Semesters => Set<Semester>();
    public DbSet<Subject> Subjects => Set<Subject>();
    public DbSet<GradePart> GradeParts => Set<GradePart>();
    public DbSet<GradeCategory> GradeCategories => Set<GradeCategory>();
    public DbSet<ScoreEntry> ScoreEntries => Set<ScoreEntry>();
    public DbSet<AttendanceRecord> AttendanceRecords => Set<AttendanceRecord>();
    public DbSet<TodoTask> TodoTasks => Set<TodoTask>();
    public DbSet<JourneyTrack> JourneyTracks => Set<JourneyTrack>();
    public DbSet<JourneyLevel> JourneyLevels => Set<JourneyLevel>();
    public DbSet<ExpEntry> ExpEntries => Set<ExpEntry>();
    public DbSet<ActivityEntry> ActivityEntries => Set<ActivityEntry>();
    public DbSet<StudyDay> StudyDays => Set<StudyDay>();
    public DbSet<QuestCompletion> QuestCompletions => Set<QuestCompletion>();
    public DbSet<UserAchievement> UserAchievements => Set<UserAchievement>();
    public DbSet<Friendship> Friendships => Set<Friendship>();

    protected override void ConfigureConventions(ModelConfigurationBuilder configuration)
    {
        configuration.Properties<DateTime>().HaveConversion<UtcConverter>();

        // Enums are saved by name, so a row reads "Present" in SSMS instead of 0.
        configuration.Properties<FormulaKind>().HaveConversion<string>().HaveMaxLength(10);
        configuration.Properties<AttendanceStatus>().HaveConversion<string>().HaveMaxLength(10);
        configuration.Properties<Intensity>().HaveConversion<string>().HaveMaxLength(10);
        configuration.Properties<ActivityKind>().HaveConversion<string>().HaveMaxLength(10);
        configuration.Properties<FriendshipStatus>().HaveConversion<string>().HaveMaxLength(10);
    }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<User>(user =>
        {
            user.HasIndex(u => u.Email).IsUnique();
            user.HasIndex(u => u.Username).IsUnique();
            user.HasOne(u => u.CharacterClass).WithMany(c => c.Users).OnDelete(DeleteBehavior.SetNull);
            SaveAsJson(user.Property(u => u.SeenCosmetics));
            user.HasOne(u => u.Settings).WithOne(s => s.User).HasForeignKey<UserSettings>(s => s.UserId);
        });

        modelBuilder.Entity<CharacterClass>(characterClass =>
        {
            characterClass.HasIndex(c => c.Slug).IsUnique();
            characterClass.HasData(
                new CharacterClass { Id = 1, Slug = "fighter", Name = "Fighter", Tagline = "Charges head-first into every deadline." },
                new CharacterClass { Id = 2, Slug = "mage", Name = "Mage", Tagline = "Channels focus into deep mastery." },
                new CharacterClass { Id = 3, Slug = "necromancer", Name = "Necromancer", Tagline = "Revives forgotten topics before exams." },
                new CharacterClass { Id = 4, Slug = "archer", Name = "Archer", Tagline = "Hits exam targets with sharp precision." },
                new CharacterClass { Id = 5, Slug = "rogue", Name = "Rogue", Tagline = "Clears study quests with lightning sprints." },
                new CharacterClass { Id = 6, Slug = "paladin", Name = "Paladin", Tagline = "Guards steady streaks and uplifts the party." });
        });

        modelBuilder.Entity<AttendanceRecord>().HasIndex(a => new { a.SubjectId, a.Date }).IsUnique();
        modelBuilder.Entity<StudyDay>().HasIndex(d => new { d.UserId, d.Date }).IsUnique();
        modelBuilder.Entity<QuestCompletion>().HasIndex(q => new { q.UserId, q.Date, q.QuestId }).IsUnique();
        modelBuilder.Entity<UserAchievement>().HasIndex(a => new { a.UserId, a.Code }).IsUnique();
        modelBuilder.Entity<ExpEntry>().HasIndex(e => new { e.UserId, e.EarnedAt });
        modelBuilder.Entity<ActivityEntry>().HasIndex(a => new { a.UserId, a.OccurredAt });

        // SQL Server allows one cascade path to a table. Tasks and journeys already go with their student,
        // so deleting a subject leaves them to AccountService and WorkspaceService.
        modelBuilder.Entity<TodoTask>().HasOne(t => t.Subject).WithMany().OnDelete(DeleteBehavior.ClientSetNull);
        modelBuilder.Entity<JourneyTrack>(track =>
        {
            track.HasOne(t => t.Subject).WithMany().OnDelete(DeleteBehavior.ClientSetNull);
            SaveAsJson(track.Property(t => t.Materials));
        });
        modelBuilder.Entity<JourneyLevel>(level =>
        {
            SaveAsJson(level.Property(l => l.Sources));
            SaveAsJson(level.Property(l => l.Files));
        });

        modelBuilder.Entity<Friendship>(friendship =>
        {
            friendship.HasIndex(f => new { f.RequesterId, f.AddresseeId }).IsUnique();
            friendship.HasOne(f => f.Requester).WithMany().OnDelete(DeleteBehavior.Restrict);
            friendship.HasOne(f => f.Addressee).WithMany().OnDelete(DeleteBehavior.Restrict);
        });
    }

    private static void SaveAsJson<T>(PropertyBuilder<List<T>> property) =>
        property.HasConversion(
            list => JsonSerializer.Serialize(list, JsonSerializerOptions.Web),
            json => JsonSerializer.Deserialize<List<T>>(json, JsonSerializerOptions.Web) ?? new List<T>(),
            new ValueComparer<List<T>>(
                (a, b) => a == b || (a != null && b != null && a.SequenceEqual(b)),
                list => list.Aggregate(0, (hash, item) => HashCode.Combine(hash, item)),
                list => list.ToList()));

    /// <summary>Every time is saved in UTC, and marked as UTC again when it is read back.</summary>
    private sealed class UtcConverter() : ValueConverter<DateTime, DateTime>(
        value => value.Kind == DateTimeKind.Local ? value.ToUniversalTime() : value,
        value => DateTime.SpecifyKind(value, DateTimeKind.Utc));
}
