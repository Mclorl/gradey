using Gradey.Models;
using Microsoft.AspNetCore.Identity;

namespace Gradey.Services;

public readonly record struct PasswordCheck(bool Succeeded, AttemptStatus Attempts);

public interface IPasswordService
{
    string Hash(User user, string password);

    /// <summary>
    /// Checks a password. Wrong ones count against the account, however it was reached, so the login page,
    /// the password form and the delete form share one limit.
    /// </summary>
    PasswordCheck Check(User user, string password, params string[] alsoCountFor);
}

public class PasswordService(IPasswordHasher<User> hasher, ILoginAttemptLimiter limiter) : IPasswordService
{
    public string Hash(User user, string password) => hasher.HashPassword(user, password);

    public PasswordCheck Check(User user, string password, params string[] alsoCountFor)
    {
        var account = $"user:{user.Id}";
        var gate = limiter.Check(account);
        if (gate.IsLocked) return new PasswordCheck(false, gate);

        if (hasher.VerifyHashedPassword(user, user.PasswordHash, password) == PasswordVerificationResult.Failed)
        {
            return new PasswordCheck(false, limiter.RegisterFailure([account, .. alsoCountFor]));
        }

        limiter.Reset(account);
        return new PasswordCheck(true, gate);
    }
}
