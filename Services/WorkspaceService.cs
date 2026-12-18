using System.Text.Json;
using Gradey.Data;
using Gradey.Models;
using Gradey.Models.Dtos;
using Microsoft.EntityFrameworkCore;

namespace Gradey.Services;

public interface IWorkspaceService
{
    /// <summary>A student's saved progress, or null when the account does not exist.</summary>
    Task<WorkspaceDto?> LoadAsync(int userId, CancellationToken cancellation = default);

    /// <summary>Creates, updates and deletes rows until the database matches the given progress.</summary>
    Task SaveAsync(int userId, WorkspaceDto workspace, CancellationToken cancellation = default);
}

public class WorkspaceService(ApplicationDbContext db, TimeProvider time) : IWorkspaceService
{
    private const string CurrentSemester = "current";
    private const int ActivitiesShown = 200;
    private const int ExpEntriesShown = 300;
    private const int SaveAttempts = 3;

    public async Task<WorkspaceDto?> LoadAsync(int userId, CancellationToken cancellation = default)
    {
        var user = await Progress(db.Users.AsNoTracking()).FirstOrDefaultAsync(u => u.Id == userId, cancellation);
        if (user is null) return null;

        var activities = await db.ActivityEntries.AsNoTracking()
            .Where(a => a.UserId == userId)
            .OrderByDescending(a => a.OccurredAt).ThenByDescending(a => a.Id)
            .Take(ActivitiesShown)
            .ToListAsync(cancellation);
        var expEntries = await db.ExpEntries.AsNoTracking()
            .Where(e => e.UserId == userId)
            .OrderByDescending(e => e.EarnedAt).ThenByDescending(e => e.Id)
            .Take(ExpEntriesShown)
            .ToListAsync(cancellation);
        var friendships = await db.Friendships.AsNoTracking()
            .Where(f => f.RequesterId == userId || f.AddresseeId == userId)
            .ToListAsync(cancellation);

        var workspace = WorkspaceMapper.ToDto(user);
        workspace.Activity = activities.ConvertAll(WorkspaceMapper.ToDto);
        workspace.ExpLog = Enumerable.Reverse(expEntries).Select(WorkspaceMapper.ToDto).ToList();
        foreach (var f in friendships)
        {
            var list = f.Status == FriendshipStatus.Accepted ? workspace.Friends
                : f.RequesterId == userId ? workspace.Outgoing
                : workspace.Incoming;
            list.Add((f.RequesterId == userId ? f.AddresseeId : f.RequesterId).ToString());
        }
        return workspace;
    }

    public async Task SaveAsync(int userId, WorkspaceDto workspace, CancellationToken cancellation = default)
    {
        for (var attempt = 1; ; attempt++)
        {
            var user = await Progress(db.Users).FirstOrDefaultAsync(u => u.Id == userId, cancellation)
                ?? throw new InvalidOperationException($"Student {userId} does not exist.");

            await ApplyAsync(user, workspace, cancellation);
            try
            {
                await db.SaveChangesAsync(cancellation);
                return;
            }
            catch (DbUpdateConcurrencyException) when (attempt < SaveAttempts)
            {
                // Another save finished first. Start again from what it left.
                db.ChangeTracker.Clear();
            }
        }
    }

    private static IQueryable<User> Progress(IQueryable<User> users) => users
        .Include(u => u.CharacterClass)
        .Include(u => u.Settings)
        .Include(u => u.Semesters).ThenInclude(s => s.Subjects).ThenInclude(s => s.Attendance)
        .Include(u => u.Semesters).ThenInclude(s => s.Subjects).ThenInclude(s => s.Parts).ThenInclude(p => p.Categories).ThenInclude(c => c.Scores)
        .Include(u => u.Tasks)
        .Include(u => u.Tracks).ThenInclude(t => t.Levels)
        .Include(u => u.StudyDays)
        .Include(u => u.Achievements)
        .Include(u => u.QuestCompletions.OrderByDescending(q => q.Date).Take(20))
        .AsSplitQuery();

    private async Task ApplyAsync(User user, WorkspaceDto workspace, CancellationToken cancellation)
    {
        var now = time.GetUtcNow().UtcDateTime;

        WorkspaceMapper.Apply(workspace.Profile, user);
        if (workspace.Profile.ClassId is { } slug && user.CharacterClass?.Slug != slug)
        {
            user.CharacterClass = await db.CharacterClasses.FirstOrDefaultAsync(c => c.Slug == slug, cancellation) ?? user.CharacterClass;
        }

        user.Settings ??= new UserSettings();
        user.Settings.SettingsJson = workspace.Settings.ValueKind == JsonValueKind.Object ? workspace.Settings.GetRawText() : "{}";
        user.Settings.UpdatedAt = now;

        var subjects = SyncSemesters(user, workspace);
        SyncTasks(user, workspace, subjects);
        SyncTracks(user, workspace, subjects);
        SyncAchievements(user, workspace);
        SyncStudyDays(user, workspace);
        await AddHistoryAsync(user, workspace, cancellation);

        var current = user.Semesters.Single(s => s.PublicId == CurrentSemester);
        user.OverallGrade = (decimal?)GradeCalculator.OverallAverage(current.Subjects);
        user.Xp = workspace.Exp;
        user.Level = GameRules.Level(workspace.Exp);
        user.ProgressSavedAt = workspace.LastActive;
        user.LastActiveAt = now;
        user.Version = Guid.NewGuid();
    }

    /// <summary>Saves the semesters and their subjects. A subject keeps its row when it moves to another semester.</summary>
    private Dictionary<string, Subject> SyncSemesters(User user, WorkspaceDto workspace)
    {
        var current = new SemesterDto
        {
            Id = CurrentSemester,
            Label = UserPreferences.Parse(user.Settings!.SettingsJson).CurrentSemester,
            Subjects = workspace.Subjects,
        };
        var subjects = user.Semesters.SelectMany(s => s.Subjects).ToList();
        var saved = new Dictionary<string, Subject>();

        var unusedSemesters = Upsert(user.Semesters, [current, .. workspace.Semesters], (semester, dto) =>
        {
            semester.Label = dto.Label;
            semester.IsCurrent = dto.Id == CurrentSemester;

            for (var i = 0; i < dto.Subjects.Count; i++)
            {
                var item = dto.Subjects[i];
                var subject = subjects.Find(s => s.PublicId == item.Id) ?? new Subject { PublicId = item.Id };
                subjects.Remove(subject);
                subject.Position = i;
                if (subject.Semester != semester) semester.Subjects.Add(subject);
                SyncSubject(subject, item);
                saved[item.Id] = subject;
            }
        });

        // Register the moves first, so that deleting an emptied semester does not take a moved subject with it.
        db.ChangeTracker.DetectChanges();
        db.RemoveRange(subjects);
        db.RemoveRange(unusedSemesters);
        return saved;
    }

    private void SyncSubject(Subject subject, SubjectDto dto)
    {
        WorkspaceMapper.Apply(dto, subject);

        Sync(subject.Parts, dto.Parts, (part, partDto) =>
        {
            WorkspaceMapper.Apply(partDto, part);
            Sync(part.Categories, partDto.Categories, (category, categoryDto) =>
            {
                WorkspaceMapper.Apply(categoryDto, category);
                Sync(category.Scores, categoryDto.Scores, (score, scoreDto) => WorkspaceMapper.Apply(scoreDto, score));
            });
        });

        var dates = subject.Attendance.ToDictionary(a => a.Date);
        foreach (var item in dto.Attendance.DistinctBy(a => a.Date))
        {
            if (!dates.Remove(item.Date, out var record))
            {
                record = new AttendanceRecord { Date = item.Date };
                subject.Attendance.Add(record);
            }
            record.Status = item.Status;
        }
        db.RemoveRange(dates.Values);
    }

    private void SyncTasks(User user, WorkspaceDto workspace, Dictionary<string, Subject> subjects) =>
        Sync(user.Tasks, workspace.Todos, (task, dto) =>
        {
            WorkspaceMapper.Apply(dto, task);
            task.Subject = subjects.GetValueOrDefault(dto.SubjectId ?? string.Empty);
        });

    private void SyncTracks(User user, WorkspaceDto workspace, Dictionary<string, Subject> subjects) =>
        Sync(user.Tracks, workspace.Tracks, (track, dto) =>
        {
            WorkspaceMapper.Apply(dto, track);
            track.IsActive = dto.Id == workspace.ActiveTrackId;
            track.Subject = subjects.GetValueOrDefault(dto.SubjectId ?? string.Empty);
            Sync(track.Levels, dto.Levels, (level, levelDto) => WorkspaceMapper.Apply(levelDto, level));
        });

    private void SyncAchievements(User user, WorkspaceDto workspace)
    {
        var unused = user.Achievements.ToDictionary(a => a.Code);
        foreach (var code in workspace.ClaimedAchievements.Union(workspace.SeenAchievementUnlocks).Union(workspace.Profile.Showcase))
        {
            if (!unused.Remove(code, out var achievement))
            {
                achievement = new UserAchievement { Code = code };
                user.Achievements.Add(achievement);
            }
            achievement.IsSeen = workspace.SeenAchievementUnlocks.Contains(code);
            achievement.IsClaimed = workspace.ClaimedAchievements.Contains(code);
            achievement.IsPinned = workspace.Profile.Showcase.Contains(code);
        }
        db.RemoveRange(unused.Values);
        user.SeenCosmetics = workspace.SeenCosmetics;
    }

    private static void SyncStudyDays(User user, WorkspaceDto workspace)
    {
        var days = user.StudyDays.ToDictionary(d => d.Date);
        foreach (var (date, activities) in workspace.Heatmap)
        {
            if (!days.TryGetValue(date, out var day))
            {
                day = new StudyDay { Date = date };
                user.StudyDays.Add(day);
            }
            day.Activities = activities;
        }
    }

    /// <summary>Adds new log entries. The browser only holds recent ones, so older rows stay.</summary>
    private async Task AddHistoryAsync(User user, WorkspaceDto workspace, CancellationToken cancellation)
    {
        if (workspace.ExpLog.Count > 0)
        {
            var oldest = workspace.ExpLog.Min(e => e.Date);
            var known = (await db.ExpEntries.Where(e => e.UserId == user.Id && e.EarnedAt >= oldest)
                .Select(e => new { e.EarnedAt, e.Amount, e.Reason }).ToListAsync(cancellation)).ToHashSet();
            user.ExpEntries = [.. workspace.ExpLog.Select(WorkspaceMapper.ToEntity).Where(e => known.Add(new { e.EarnedAt, e.Amount, e.Reason }))];
        }

        if (workspace.Activity.Count > 0)
        {
            var oldest = workspace.Activity.Min(a => a.Date);
            var known = (await db.ActivityEntries.Where(a => a.UserId == user.Id && a.OccurredAt >= oldest)
                .Select(a => a.PublicId).ToListAsync(cancellation)).ToHashSet();
            user.Activities = [.. workspace.Activity.Where(a => known.Add(a.Id)).Reverse().Select(WorkspaceMapper.ToEntity)];
        }

        var today = workspace.QuestsDone.Date;
        foreach (var quest in workspace.QuestsDone.Ids.Distinct().Where(id => !user.QuestCompletions.Any(q => q.Date == today && q.QuestId == id)).ToList())
        {
            user.QuestCompletions.Add(new QuestCompletion { Date = today, QuestId = quest });
        }
    }

    /// <summary>Makes the rows match the items: updates the ones still there, adds new ones and deletes the rest.</summary>
    private void Sync<TRow, TItem>(ICollection<TRow> rows, List<TItem> items, Action<TRow, TItem> apply)
        where TRow : ClientRecord, new()
        where TItem : IClientItem =>
        db.RemoveRange(Upsert(rows, items, apply));

    /// <summary>Updates or adds a row for every item, and returns the rows that have no item anymore.</summary>
    private static List<TRow> Upsert<TRow, TItem>(ICollection<TRow> rows, List<TItem> items, Action<TRow, TItem> apply)
        where TRow : ClientRecord, new()
        where TItem : IClientItem
    {
        var unused = rows.ToList();
        for (var i = 0; i < items.Count; i++)
        {
            var item = items[i];
            var row = unused.Find(r => r.PublicId == item.Id);
            if (row is null)
            {
                row = new TRow { PublicId = item.Id };
                rows.Add(row);
            }
            unused.Remove(row);
            row.Position = i;
            apply(row, item);
        }
        return unused;
    }
}
