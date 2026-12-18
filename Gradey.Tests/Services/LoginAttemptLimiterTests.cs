using Gradey.Services;
using Gradey.Tests.Support;
using Microsoft.Extensions.Options;

namespace Gradey.Tests.Services;

[TestFixture]
public class LoginAttemptLimiterTests
{
    private const string Account = "user:1";

    private TestClock _clock = null!;
    private LoginAttemptLimiter _limiter = null!;

    [SetUp]
    public void SetUp()
    {
        _clock = new TestClock();
        var options = new LoginSecurityOptions { MaxFailedAttempts = 5, LockoutMinutes = 15, MaxFailedAttemptsPerIp = 20 };
        _limiter = new LoginAttemptLimiter(Options.Create(options), _clock);
    }

    [Test]
    public void Counts_down_the_attempts_that_are_left()
    {
        // Act
        var status = _limiter.RegisterFailure(Account);

        // Assert
        Assert.That((status.IsLocked, status.AttemptsRemaining), Is.EqualTo((false, 4)));
    }

    [Test]
    public void Locks_on_the_fifth_wrong_password()
    {
        // Arrange
        Fail(4);

        // Act
        var status = _limiter.RegisterFailure(Account);

        // Assert
        Assert.That(status.IsLocked, Is.True);
        Assert.That(status.RetryAfter, Is.EqualTo(TimeSpan.FromMinutes(15)));
    }

    [Test]
    public void Unlocks_once_the_wait_is_over()
    {
        // Arrange
        Fail(5);

        // Act
        _clock.Advance(TimeSpan.FromMinutes(15));

        // Assert
        Assert.That(_limiter.Check(Account).IsLocked, Is.False);
    }

    [Test]
    public void Reset_forgets_earlier_failures()
    {
        // Arrange
        Fail(4);

        // Act
        _limiter.Reset(Account);

        // Assert
        Assert.That(_limiter.RegisterFailure(Account).AttemptsRemaining, Is.EqualTo(4));
    }

    [Test]
    public void Locking_one_account_leaves_others_alone()
    {
        // Arrange
        Fail(5);

        // Act
        var other = _limiter.Check("user:2");

        // Assert
        Assert.That(other.IsLocked, Is.False);
    }

    [Test]
    public void An_address_gets_more_attempts_than_an_account()
    {
        // Arrange: 19 wrong passwords, each for a different account.
        for (var i = 0; i < 19; i++) _limiter.RegisterFailure("ip:10.0.0.1", $"user:{i}");

        // Act
        var before = _limiter.Check("ip:10.0.0.1");
        _limiter.RegisterFailure("ip:10.0.0.1", "user:19");
        var after = _limiter.Check("ip:10.0.0.1");

        // Assert
        Assert.That((before.IsLocked, after.IsLocked), Is.EqualTo((false, true)));
    }

    private void Fail(int times)
    {
        for (var i = 0; i < times; i++) _limiter.RegisterFailure(Account);
    }
}
