using System.Text.Json;

namespace Gradey.Services;

/// <summary>The few settings the server reads. The rest only matter to the browser.</summary>
public record UserPreferences
{
    public string SemesterLabel { get; init; } = "1st Semester";
    public string SchoolYear { get; init; } = string.Empty;
    public decimal TargetGoal { get; init; } = 90;
    public string TimeZone { get; init; } = "UTC";

    public string CurrentSemester => SchoolYear.Length == 0 ? SemesterLabel : $"{SemesterLabel} · {SchoolYear}";

    public static UserPreferences Parse(string? settingsJson)
    {
        if (string.IsNullOrWhiteSpace(settingsJson)) return new UserPreferences();
        try
        {
            return JsonSerializer.Deserialize<UserPreferences>(settingsJson, JsonSerializerOptions.Web) ?? new UserPreferences();
        }
        catch (JsonException)
        {
            return new UserPreferences();
        }
    }

    public DateTime ToLocalTime(DateTime utc) =>
        TimeZoneInfo.TryFindSystemTimeZoneById(TimeZone, out var zone) ? TimeZoneInfo.ConvertTimeFromUtc(utc, zone) : utc;
}
