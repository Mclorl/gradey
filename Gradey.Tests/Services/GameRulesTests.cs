using Gradey.Services;

namespace Gradey.Tests.Services;

[TestFixture]
public class GameRulesTests
{
    private static readonly DateOnly Today = new(2026, 12, 18);

    [TestCase(0, 0)]
    [TestCase(9, 0)]
    [TestCase(10, 1)]
    [TestCase(57, 5)]
    public void Level_goes_up_every_10_EXP(int exp, int expected)
    {
        // Act
        var level = GameRules.Level(exp);

        // Assert
        Assert.That(level, Is.EqualTo(expected));
    }

    [Test]
    public void Streak_counts_consecutive_days_up_to_today()
    {
        // Arrange
        DateOnly[] days = [Today, Today.AddDays(-1), Today.AddDays(-2), Today.AddDays(-4)];

        // Act
        var streak = GameRules.Streak(days, Today);

        // Assert
        Assert.That(streak, Is.EqualTo(3));
    }

    [Test]
    public void Streak_is_kept_until_a_whole_day_is_missed()
    {
        // Arrange
        DateOnly[] studiedYesterday = [Today.AddDays(-1), Today.AddDays(-2)];
        DateOnly[] missedYesterday = [Today.AddDays(-2), Today.AddDays(-3)];

        // Act
        var kept = GameRules.Streak(studiedYesterday, Today);
        var lost = GameRules.Streak(missedYesterday, Today);

        // Assert
        Assert.That((kept, lost), Is.EqualTo((2, 0)));
    }

    [Test]
    public void Streak_is_zero_without_study_days()
    {
        // Act
        var streak = GameRules.Streak([], Today);

        // Assert
        Assert.That(streak, Is.Zero);
    }
}
