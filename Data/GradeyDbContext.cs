using Gradey.Models;
using Microsoft.EntityFrameworkCore;

namespace Gradey.Data;

public class GradeyDbContext : DbContext
{
    public GradeyDbContext(DbContextOptions<GradeyDbContext> options) : base(options)
    {
    }

    public DbSet<User> Users => Set<User>();
    public DbSet<CharacterClass> CharacterClasses => Set<CharacterClass>();
    public DbSet<UserSettings> UserSettings => Set<UserSettings>();
    public DbSet<UserAppState> UserAppStates => Set<UserAppState>();

    public static IReadOnlyList<CharacterClass> DefaultClasses => new List<CharacterClass>
    {
        new()
        {
            Id = 1,
            Slug = "fighter",
            Name = "Fighter",
            Tagline = "Cuts through tough deadlines with steady discipline.",
            IconPath = "/images/classes/fighter.png",
            AccentColor = "#E11D48",
            DisplayOrder = 1,
        },
        new()
        {
            Id = 2,
            Slug = "mage",
            Name = "Mage",
            Tagline = "Masters complex concepts and unlocks bonus XP.",
            IconPath = "/images/classes/mage.png",
            AccentColor = "#9333EA",
            DisplayOrder = 2,
        },
        new()
        {
            Id = 3,
            Slug = "necromancer",
            Name = "Necromancer",
            Tagline = "Revives overdue tasks into unstoppable streaks.",
            IconPath = "/images/classes/necromancer.png",
            AccentColor = "#14B8A6",
            DisplayOrder = 3,
        },
        new()
        {
            Id = 4,
            Slug = "archer",
            Name = "Archer",
            Tagline = "Hits every exam target with sharp precision.",
            IconPath = "/images/classes/archer.png",
            AccentColor = "#84CC16",
            DisplayOrder = 4,
        },
        new()
        {
            Id = 5,
            Slug = "rogue",
            Name = "Rogue",
            Tagline = "Clears daily study quests with lightning speed.",
            IconPath = "/images/classes/rogue.png",
            AccentColor = "#06B6D4",
            DisplayOrder = 5,
        },
        new()
        {
            Id = 6,
            Slug = "paladin",
            Name = "Paladin",
            Tagline = "Guards study streaks and uplifts the whole party.",
            IconPath = "/images/classes/paladin.png",
            AccentColor = "#F59E0B",
            DisplayOrder = 6,
        },
    };

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<CharacterClass>(entity =>
        {
            entity.HasIndex(c => c.Slug).IsUnique();
            entity.HasData(DefaultClasses);
        });

        modelBuilder.Entity<User>(entity =>
        {
            entity.HasIndex(u => u.Email).IsUnique();
            entity.HasOne(u => u.CharacterClass)
                .WithMany(c => c.Users)
                .HasForeignKey(u => u.CharacterClassId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        modelBuilder.Entity<UserSettings>(entity =>
        {
            entity.HasIndex(s => s.UserId).IsUnique();
            entity.HasOne(s => s.User)
                .WithOne()
                .HasForeignKey<UserSettings>(s => s.UserId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<UserAppState>(entity =>
        {
            entity.HasIndex(s => s.UserId).IsUnique();
            entity.HasOne(s => s.User)
                .WithOne()
                .HasForeignKey<UserAppState>(s => s.UserId)
                .OnDelete(DeleteBehavior.Cascade);
        });
    }
}
