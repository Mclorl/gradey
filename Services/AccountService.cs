using Gradey.Data;
using Gradey.Models;
using Gradey.Models.Dtos;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace Gradey.Services;

/// <summary>Either the account, or the reason it could not be saved.</summary>
public record AccountResult(User? User, string? Error);

public interface IAccountService
{
    Task<AccountResult> RegisterAsync(RegisterRequest request, CancellationToken cancellation = default);

    /// <summary>Finds an account by its username or email.</summary>
    Task<User?> FindAsync(string identifier, CancellationToken cancellation = default);

    Task<User?> GetAsync(int userId, CancellationToken cancellation = default);
    Task<AccountResult> UpdateAsync(int userId, UpdateAccountRequest request, CancellationToken cancellation = default);
    Task ChangePasswordAsync(User user, string newPassword, CancellationToken cancellation = default);
    Task DeleteAsync(int userId, CancellationToken cancellation = default);
}

public class AccountService(ApplicationDbContext db, IPasswordHasher<User> hasher, TimeProvider time) : IAccountService
{
    public async Task<AccountResult> RegisterAsync(RegisterRequest request, CancellationToken cancellation = default)
    {
        var now = time.GetUtcNow().UtcDateTime;
        var user = new User
        {
            Username = request.Username,
            Email = NormalizeEmail(request.Email),
            DisplayName = request.Username,
            CreatedAt = now,
            LastActiveAt = now,
        };
        user.PasswordHash = hasher.HashPassword(user, request.Password);

        if (await FindConflictAsync(user, cancellation) is { } conflict) return new AccountResult(null, conflict);

        db.Users.Add(user);
        return await SaveAsync(user, cancellation);
    }

    public Task<User?> FindAsync(string identifier, CancellationToken cancellation = default)
    {
        var name = identifier.Trim().TrimStart('@').ToLowerInvariant();
        return db.Users.FirstOrDefaultAsync(u => u.Email == name || u.Username.ToLower() == name, cancellation);
    }

    public Task<User?> GetAsync(int userId, CancellationToken cancellation = default) =>
        db.Users.FirstOrDefaultAsync(u => u.Id == userId, cancellation);

    public async Task<AccountResult> UpdateAsync(int userId, UpdateAccountRequest request, CancellationToken cancellation = default)
    {
        var user = await db.Users.FirstAsync(u => u.Id == userId, cancellation);
        user.Username = request.Username;
        user.Email = NormalizeEmail(request.Email);

        if (await FindConflictAsync(user, cancellation) is { } conflict) return new AccountResult(null, conflict);

        return await SaveAsync(user, cancellation);
    }

    public async Task ChangePasswordAsync(User user, string newPassword, CancellationToken cancellation = default)
    {
        user.PasswordHash = hasher.HashPassword(user, newPassword);
        await db.SaveChangesAsync(cancellation);
    }

    public async Task DeleteAsync(int userId, CancellationToken cancellation = default)
    {
        // These rows do not follow their student or subject on their own; see ApplicationDbContext.
        db.RemoveRange(await db.Friendships.Where(f => f.RequesterId == userId || f.AddresseeId == userId).ToListAsync(cancellation));
        db.RemoveRange(await db.TodoTasks.Where(t => t.UserId == userId).ToListAsync(cancellation));
        db.RemoveRange(await db.JourneyTracks.Where(t => t.UserId == userId).ToListAsync(cancellation));
        db.RemoveRange(await db.Users.Where(u => u.Id == userId).ToListAsync(cancellation));
        await db.SaveChangesAsync(cancellation);
    }

    private async Task<AccountResult> SaveAsync(User user, CancellationToken cancellation)
    {
        try
        {
            await db.SaveChangesAsync(cancellation);
            return new AccountResult(user, null);
        }
        catch (DbUpdateException) when (db.Entry(user).State is EntityState.Added or EntityState.Modified)
        {
            // Someone took the name between the check and the save. Anything else is a real failure.
            if (await FindConflictAsync(user, cancellation) is { } conflict) return new AccountResult(null, conflict);
            throw;
        }
    }

    private async Task<string?> FindConflictAsync(User user, CancellationToken cancellation)
    {
        var username = user.Username.ToLowerInvariant();
        var others = db.Users.AsNoTracking().Where(u => u.Id != user.Id);
        if (await others.AnyAsync(u => u.Username.ToLower() == username, cancellation)) return "That username is already taken.";
        if (await others.AnyAsync(u => u.Email == user.Email, cancellation)) return "An account with this email already exists.";
        return null;
    }

    private static string NormalizeEmail(string email) => email.Trim().ToLowerInvariant();
}
