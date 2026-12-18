namespace Gradey.Services;

/// <summary>Game rules the server needs too. The browser's copy is ClientApp/src/lib/game.ts.</summary>
public static class GameRules
{
    private const int ExpPerLevel = 10;

    public static int Level(int exp) => exp / ExpPerLevel;

    /// <summary>Days studied in a row, up to today. Today may still be empty without ending the streak.</summary>
    public static int Streak(IEnumerable<DateOnly> studyDays, DateOnly today)
    {
        var days = studyDays.ToHashSet();
        if (days.Count == 0) return 0;

        // A student's own date can be a day ahead of the server's, so count back from their newest day.
        var day = days.Max();
        if (day < today.AddDays(-1)) return 0;

        var streak = 0;
        while (days.Contains(day))
        {
            streak++;
            day = day.AddDays(-1);
        }
        return streak;
    }
}
