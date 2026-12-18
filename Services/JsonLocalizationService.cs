using System.Text.Json;
using System.Text.RegularExpressions;

namespace Gradey.Services;

/// <summary>
/// Single source of truth for Gradey translations. It loads
/// wwwroot/locales/{en,tl,ceb}.json once and serves both Razor views and the
/// React islands (the active dictionary is injected into _Layout).
/// Only en, tl and ceb are supported; missing keys fall back to English and
/// are logged as warnings.
/// </summary>
public partial class JsonLocalizationService
{
    public const string CookieName = "gradey_lang";
    public const string ItemsKey = "Lang";
    public const string DefaultLanguage = "en";
    public static readonly string[] SupportedLanguages = ["en", "tl", "ceb"];

    private readonly Dictionary<string, Dictionary<string, string>> _dictionaries = new(StringComparer.OrdinalIgnoreCase);
    private readonly HashSet<string> _reportedMissing = new(StringComparer.Ordinal);
    private readonly ILogger<JsonLocalizationService> _logger;

    public JsonLocalizationService(IWebHostEnvironment env, ILogger<JsonLocalizationService> logger)
    {
        _logger = logger;
        var webRoot = string.IsNullOrWhiteSpace(env.WebRootPath)
            ? Path.Combine(env.ContentRootPath, "wwwroot")
            : env.WebRootPath;
        var directory = Path.Combine(webRoot, "locales");

        foreach (var language in SupportedLanguages)
        {
            var file = Path.Combine(directory, $"{language}.json");
            try
            {
                if (!File.Exists(file)) continue;
                var json = File.ReadAllText(file);
                _dictionaries[language] =
                    JsonSerializer.Deserialize<Dictionary<string, string>>(json)
                    ?? new Dictionary<string, string>(StringComparer.Ordinal);
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Could not load Gradey locale file {File}", file);
            }
        }
    }

    public static bool IsSupported(string? language) =>
        !string.IsNullOrWhiteSpace(language) &&
        SupportedLanguages.Contains(language.Trim(), StringComparer.OrdinalIgnoreCase);

    /// <summary>Strictly maps to en/tl/ceb; anything unknown becomes English.</summary>
    public static string Normalize(string? language) => (language ?? string.Empty).Trim().ToLowerInvariant() switch
    {
        "tl" or "fil" or "filipino" or "tagalog" => "tl",
        "ceb" or "bisaya" or "cebuano" => "ceb",
        _ => DefaultLanguage,
    };

    /// <summary>Resolved language for this request (middleware stores it in HttpContext.Items).</summary>
    public string Language(HttpContext? context)
    {
        if (context?.Items[ItemsKey] is string resolved) return Normalize(resolved);
        return Normalize(context?.Request.Cookies[CookieName]);
    }

    public static CookieOptions LanguageCookie() => new()
    {
        Path = "/",
        MaxAge = TimeSpan.FromDays(365),
        SameSite = SameSiteMode.Lax,
        IsEssential = true,
    };

    public Dictionary<string, string> Translations(string? language) =>
        _dictionaries.GetValueOrDefault(Normalize(language)) ?? new Dictionary<string, string>();

    /// <summary>JSON safe to embed inside an inline &lt;script&gt; element.</summary>
    public string TranslationsJson(string? language) =>
        JsonSerializer.Serialize(Translations(language)).Replace("</", "<\\/");

    /// <summary>Look up a key for a language, falling back to English and flagging gaps.</summary>
    public string T(string key, string? language = null, IReadOnlyDictionary<string, object?>? vars = null)
    {
        var lang = Normalize(language);
        var dictionary = _dictionaries.GetValueOrDefault(lang);
        var english = _dictionaries.GetValueOrDefault(DefaultLanguage);

        string? text = null;
        dictionary?.TryGetValue(key, out text);
        if (text is null)
        {
            if (_reportedMissing.Add($"{lang}:{key}"))
            {
                _logger.LogWarning("[i18n] Missing {Language} translation for key: {Key}", lang, key);
            }
            english?.TryGetValue(key, out text);
        }

        var value = string.IsNullOrEmpty(text) ? key : text;
        if (vars is null || vars.Count == 0) return value;
        return PlaceholderRegex().Replace(value, m =>
            vars.TryGetValue(m.Groups[1].Value, out var replacement) ? replacement?.ToString() ?? string.Empty : m.Value);
    }

    [GeneratedRegex(@"\{(\w+)\}")]
    private static partial Regex PlaceholderRegex();
}
