using Gradey.Data;
using Gradey.Models;
using Microsoft.EntityFrameworkCore;

namespace Gradey.Services;

/// <summary>Keeps track of the browsers a student is signed in on.</summary>
public interface ISessionService
{
    Task<UserSession> StartAsync(int userId, string? userAgent, string? ipAddress, CancellationToken cancellation = default);

    /// <summary>Whether the session still counts. Using it also updates when it was last seen.</summary>
    Task<bool> IsActiveAsync(int userId, Guid sessionId, CancellationToken cancellation = default);

    Task<IReadOnlyList<UserSession>> ListAsync(int userId, CancellationToken cancellation = default);
    Task<bool> EndAsync(int userId, Guid sessionId, CancellationToken cancellation = default);
    Task EndOthersAsync(int userId, Guid currentSessionId, CancellationToken cancellation = default);
}

public class SessionService(ApplicationDbContext db, TimeProvider time) : ISessionService
{
    /// <summary>How long a browser stays signed in without being used.</summary>
    public static readonly TimeSpan Lifetime = TimeSpan.FromDays(7);

    private static readonly TimeSpan TouchEvery = TimeSpan.FromMinutes(1);

    private DateTime Now => time.GetUtcNow().UtcDateTime;

    public async Task<UserSession> StartAsync(int userId, string? userAgent, string? ipAddress, CancellationToken cancellation = default)
    {
        var expired = Now - Lifetime;
        await db.UserSessions.Where(s => s.UserId == userId && s.LastSeenAt < expired).ExecuteDeleteAsync(cancellation);

        var session = new UserSession
        {
            Id = Guid.NewGuid(),
            UserId = userId,
            Device = DeviceName.From(userAgent),
            IpAddress = ipAddress,
            CreatedAt = Now,
            LastSeenAt = Now,
        };
        db.UserSessions.Add(session);
        await db.SaveChangesAsync(cancellation);
        return session;
    }

    public async Task<bool> IsActiveAsync(int userId, Guid sessionId, CancellationToken cancellation = default)
    {
        var lastSeen = await Active(userId)
            .Where(s => s.Id == sessionId)
            .Select(s => (DateTime?)s.LastSeenAt)
            .FirstOrDefaultAsync(cancellation);
        if (lastSeen is null) return false;

        if (Now - lastSeen >= TouchEvery)
        {
            var now = Now;
            await db.UserSessions.Where(s => s.Id == sessionId)
                .ExecuteUpdateAsync(set => set.SetProperty(s => s.LastSeenAt, now), cancellation);
        }
        return true;
    }

    public async Task<IReadOnlyList<UserSession>> ListAsync(int userId, CancellationToken cancellation = default) =>
        await Active(userId).AsNoTracking().OrderByDescending(s => s.LastSeenAt).ToListAsync(cancellation);

    public async Task<bool> EndAsync(int userId, Guid sessionId, CancellationToken cancellation = default) =>
        await db.UserSessions.Where(s => s.UserId == userId && s.Id == sessionId).ExecuteDeleteAsync(cancellation) > 0;

    public Task EndOthersAsync(int userId, Guid currentSessionId, CancellationToken cancellation = default) =>
        db.UserSessions.Where(s => s.UserId == userId && s.Id != currentSessionId).ExecuteDeleteAsync(cancellation);

    private IQueryable<UserSession> Active(int userId)
    {
        var expired = Now - Lifetime;
        return db.UserSessions.Where(s => s.UserId == userId && s.LastSeenAt >= expired);
    }
}
