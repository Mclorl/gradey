using System.Collections.Concurrent;
using Microsoft.Extensions.Options;

namespace Gradey.Services;

/// <summary>Settings bound from the "LoginSecurity" section of appsettings.json.</summary>
public class LoginSecurityOptions
{
    /// <summary>Wrong passwords allowed per account (or per typed identifier) before it is locked.</summary>
    public int MaxFailedAttempts { get; set; } = 5;

    /// <summary>How long a lock lasts, and how long a failure is remembered.</summary>
    public int LockoutMinutes { get; set; } = 15;

    /// <summary>
    /// Wrong passwords allowed from a single IP address before that IP is locked.
    /// Higher than the per-account limit so a shared campus/Wi-Fi IP is not blocked too easily.
    /// </summary>
    public int MaxFailedAttemptsPerIp { get; set; } = 20;
}

public readonly record struct AttemptStatus(bool IsLocked, TimeSpan RetryAfter, int AttemptsRemaining);

public interface ILoginAttemptLimiter
{
    /// <summary>Is any of these keys currently locked? Call BEFORE checking the password.</summary>
    AttemptStatus Check(params string[] keys);

    /// <summary>Record a wrong password against every key. Call AFTER a failed check.</summary>
    AttemptStatus RegisterFailure(params string[] keys);

    /// <summary>Forget the failures for these keys. Call after a successful login.</summary>
    void Reset(params string[] keys);
}

/// <summary>
/// Tracks failed password attempts in memory. Keys are free-form strings; any key starting
/// with "ip:" uses the per-IP limit, every other key uses the per-account limit.
/// State lives in this process only: it resets when the app restarts and is not shared
/// between multiple server instances (use a distributed cache if you ever scale out).
/// </summary>
public sealed class LoginAttemptLimiter : ILoginAttemptLimiter
{
    private sealed class Entry
    {
        public readonly object Gate = new();
        public int Failures;
        public DateTime WindowStart;
        public DateTime? LockedUntil;
    }

    private const string IpPrefix = "ip:";
    private const int SweepEvery = 200;

    private readonly ConcurrentDictionary<string, Entry> _entries = new();
    private readonly LoginSecurityOptions _options;
    private readonly TimeProvider _time;
    private int _calls;

    public LoginAttemptLimiter(IOptions<LoginSecurityOptions> options, TimeProvider? time = null)
    {
        _options = options.Value;
        _time = time ?? TimeProvider.System;
    }

    private TimeSpan Window => TimeSpan.FromMinutes(Math.Max(1, _options.LockoutMinutes));

    private int LimitFor(string key) =>
        Math.Max(1, key.StartsWith(IpPrefix, StringComparison.Ordinal)
            ? _options.MaxFailedAttemptsPerIp
            : _options.MaxFailedAttempts);

    public AttemptStatus Check(params string[] keys)
    {
        Sweep();
        var now = _time.GetUtcNow().UtcDateTime;
        return Evaluate(keys, now);
    }

    public AttemptStatus RegisterFailure(params string[] keys)
    {
        Sweep();
        var now = _time.GetUtcNow().UtcDateTime;

        foreach (var key in keys)
        {
            var entry = _entries.GetOrAdd(key, _ => new Entry { WindowStart = now });
            lock (entry.Gate)
            {
                var lockExpired = entry.LockedUntil is { } until && until <= now;
                var windowExpired = now - entry.WindowStart >= Window;
                if (lockExpired || windowExpired)
                {
                    entry.Failures = 0;
                    entry.LockedUntil = null;
                    entry.WindowStart = now;
                }

                // Keep counting while locked only up to the limit; no point extending the lock
                // for requests that should have been rejected by Check() already.
                if (entry.LockedUntil is null)
                {
                    entry.Failures++;
                    if (entry.Failures >= LimitFor(key))
                    {
                        entry.LockedUntil = now + Window;
                    }
                }
            }
        }

        return Evaluate(keys, now);
    }

    public void Reset(params string[] keys)
    {
        foreach (var key in keys)
        {
            _entries.TryRemove(key, out _);
        }
    }

    private AttemptStatus Evaluate(string[] keys, DateTime now)
    {
        var locked = false;
        var retryAfter = TimeSpan.Zero;
        var remaining = int.MaxValue;

        foreach (var key in keys)
        {
            if (!_entries.TryGetValue(key, out var entry)) continue;

            lock (entry.Gate)
            {
                if (entry.LockedUntil is { } until && until > now)
                {
                    locked = true;
                    var left = until - now;
                    if (left > retryAfter) retryAfter = left;
                    remaining = 0;
                    continue;
                }

                if (now - entry.WindowStart >= Window) continue; // stale, treated as clean

                // Only account-level keys are reported to the user; the IP counter stays internal.
                if (!key.StartsWith(IpPrefix, StringComparison.Ordinal))
                {
                    remaining = Math.Min(remaining, Math.Max(0, LimitFor(key) - entry.Failures));
                }
            }
        }

        if (remaining == int.MaxValue)
        {
            remaining = Math.Max(1, _options.MaxFailedAttempts);
        }

        return new AttemptStatus(locked, retryAfter, remaining);
    }

    /// <summary>Drop old entries every so often so the dictionary cannot grow without bound.</summary>
    private void Sweep()
    {
        if (Interlocked.Increment(ref _calls) % SweepEvery != 0) return;

        var now = _time.GetUtcNow().UtcDateTime;
        foreach (var (key, entry) in _entries)
        {
            lock (entry.Gate)
            {
                var lockActive = entry.LockedUntil is { } until && until > now;
                var windowActive = now - entry.WindowStart < Window;
                if (!lockActive && !windowActive)
                {
                    _entries.TryRemove(key, out _);
                }
            }
        }
    }
}
