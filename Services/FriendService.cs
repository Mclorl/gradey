using Gradey.Data;
using Gradey.Models;
using Gradey.Models.Dtos;
using Microsoft.EntityFrameworkCore;

namespace Gradey.Services;

public interface IFriendService
{
    Task<FriendCircleDto> GetCircleAsync(int userId, CancellationToken cancellation = default);
    Task<IReadOnlyList<StudentCardDto>> SearchAsync(int userId, string query, CancellationToken cancellation = default);
    Task<IReadOnlyList<StudentCardDto>> LeaderboardAsync(int userId, bool everyone, CancellationToken cancellation = default);

    /// <summary>Sends a request, or accepts the one the other student already sent. Null when there is no such student.</summary>
    Task<FriendshipStatus?> RequestAsync(int userId, int otherId, CancellationToken cancellation = default);

    Task<bool> AcceptAsync(int userId, int requesterId, CancellationToken cancellation = default);

    /// <summary>Unfriends a student, declines their request, or takes back one's own.</summary>
    Task<bool> RemoveAsync(int userId, int otherId, CancellationToken cancellation = default);
}

public class FriendService(ApplicationDbContext db, TimeProvider time) : IFriendService
{
    private const int SearchResults = 5;
    private const int LeaderboardSize = 50;

    private DateTime Now => time.GetUtcNow().UtcDateTime;

    public async Task<FriendCircleDto> GetCircleAsync(int userId, CancellationToken cancellation = default)
    {
        var friendships = await db.Friendships.AsNoTracking()
            .Where(f => f.RequesterId == userId || f.AddresseeId == userId)
            .ToListAsync(cancellation);
        var ids = friendships.Select(f => Other(f, userId)).ToList();
        var cards = (await CardsAsync(db.Users.Where(u => ids.Contains(u.Id)), cancellation)).ToDictionary(c => c.Id);

        List<StudentCardDto> Pick(Func<Friendship, bool> match) =>
            [.. friendships.Where(match).Select(f => cards[Other(f, userId).ToString()]).OrderBy(c => c.DisplayName)];

        return new FriendCircleDto(
            Pick(f => f.Status == FriendshipStatus.Accepted),
            Pick(f => f.Status == FriendshipStatus.Pending && f.AddresseeId == userId),
            Pick(f => f.Status == FriendshipStatus.Pending && f.RequesterId == userId));
    }

    public async Task<IReadOnlyList<StudentCardDto>> SearchAsync(int userId, string query, CancellationToken cancellation = default)
    {
        var name = query.Trim().TrimStart('@').ToLowerInvariant();
        if (name.Length == 0) return [];

        var matches = db.Users
            .Where(u => u.Id != userId && (u.Username.ToLower().Contains(name) || u.DisplayName.ToLower().Contains(name)))
            .OrderBy(u => u.Username.Length).ThenBy(u => u.Username)
            .Take(SearchResults);
        return await CardsAsync(matches, cancellation);
    }

    public async Task<IReadOnlyList<StudentCardDto>> LeaderboardAsync(int userId, bool everyone, CancellationToken cancellation = default)
    {
        var weekAgo = Now.AddDays(-7);
        var students = db.Users.AsQueryable();
        if (!everyone)
        {
            var friends = db.Friendships
                .Where(f => f.Status == FriendshipStatus.Accepted && (f.RequesterId == userId || f.AddresseeId == userId))
                .Select(f => f.RequesterId == userId ? f.AddresseeId : f.RequesterId);
            students = students.Where(u => u.Id == userId || friends.Contains(u.Id));
        }

        var top = students
            .OrderByDescending(u => u.ExpEntries.Where(e => e.EarnedAt >= weekAgo).Sum(e => e.Amount))
            .ThenByDescending(u => u.Xp)
            .ThenBy(u => u.Username)
            .Take(LeaderboardSize);
        return await CardsAsync(top, cancellation);
    }

    public async Task<FriendshipStatus?> RequestAsync(int userId, int otherId, CancellationToken cancellation = default)
    {
        if (userId == otherId || !await db.Users.AnyAsync(u => u.Id == otherId, cancellation)) return null;

        var existing = await Between(userId, otherId).FirstOrDefaultAsync(cancellation);
        if (existing is null)
        {
            existing = new Friendship { RequesterId = userId, AddresseeId = otherId, CreatedAt = Now };
            db.Friendships.Add(existing);
        }
        else if (existing.Status == FriendshipStatus.Pending && existing.AddresseeId == userId)
        {
            Accept(existing);
        }
        await db.SaveChangesAsync(cancellation);
        return existing.Status;
    }

    public async Task<bool> AcceptAsync(int userId, int requesterId, CancellationToken cancellation = default)
    {
        var request = await db.Friendships.FirstOrDefaultAsync(
            f => f.RequesterId == requesterId && f.AddresseeId == userId && f.Status == FriendshipStatus.Pending, cancellation);
        if (request is null) return false;

        Accept(request);
        await db.SaveChangesAsync(cancellation);
        return true;
    }

    public async Task<bool> RemoveAsync(int userId, int otherId, CancellationToken cancellation = default)
    {
        var found = await Between(userId, otherId).ToListAsync(cancellation);
        db.RemoveRange(found);
        await db.SaveChangesAsync(cancellation);
        return found.Count > 0;
    }

    private void Accept(Friendship request)
    {
        request.Status = FriendshipStatus.Accepted;
        request.AcceptedAt = Now;
    }

    private IQueryable<Friendship> Between(int a, int b) =>
        db.Friendships.Where(f => (f.RequesterId == a && f.AddresseeId == b) || (f.RequesterId == b && f.AddresseeId == a));

    private static int Other(Friendship friendship, int userId) =>
        friendship.RequesterId == userId ? friendship.AddresseeId : friendship.RequesterId;

    private async Task<List<StudentCardDto>> CardsAsync(IQueryable<User> students, CancellationToken cancellation)
    {
        var weekAgo = Now.AddDays(-7);
        var today = DateOnly.FromDateTime(Now);
        var yearAgo = today.AddYears(-1);

        var rows = await students.AsNoTracking()
            .Select(u => new
            {
                User = u,
                ClassId = u.CharacterClass!.Slug,
                WeeklyExp = u.ExpEntries.Where(e => e.EarnedAt >= weekAgo).Sum(e => e.Amount),
                StudyDays = u.StudyDays.Where(d => d.Date >= yearAgo).Select(d => d.Date).ToList(),
            })
            .ToListAsync(cancellation);

        return rows.ConvertAll(r => new StudentCardDto(
            r.User.Id.ToString(),
            r.User.Username,
            r.User.DisplayName,
            r.ClassId,
            WorkspaceMapper.Avatar(r.User),
            r.User.Level,
            r.User.Xp,
            r.WeeklyExp,
            GameRules.Streak(r.StudyDays, today),
            r.User.LastActiveAt));
    }
}
