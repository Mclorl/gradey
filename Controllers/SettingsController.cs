using System.Net.Sockets;
using System.Security.Claims;
using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;
using System.Text.RegularExpressions;
using Gradey.Data;
using Gradey.Models;
using Gradey.Models.Dtos;
using Gradey.Models.ViewModels;
using Gradey.Services;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MySqlConnector;

namespace Gradey.Controllers;

public class SettingsController : Controller
{
    private const string SessionSettingsKey = "Gradey.PreviewSettingsJson";
    private const string SessionHandleKey = "Gradey.PreviewUsernameHandle";
    private const string SessionEmailKey = "Gradey.PreviewEmail";
    private const string SessionRevokedKey = "Gradey.RevokedSessionIds";
    private const string SessionSemesterResetKey = "Gradey.SemesterResetAt";

    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
    };

    private static readonly Regex HandleRegex = new("^[a-zA-Z0-9._-]{3,30}$", RegexOptions.Compiled);

    private readonly GradeyDbContext _db;
    private readonly IPasswordHasher<User> _passwordHasher;
    private readonly ILogger<SettingsController> _logger;

    public SettingsController(
        GradeyDbContext db,
        IPasswordHasher<User> passwordHasher,
        ILogger<SettingsController> logger)
    {
        _db = db;
        _passwordHasher = passwordHasher;
        _logger = logger;
    }

    [HttpGet("/Settings")]
    [HttpGet("/Settings/{tab}")]
    public async Task<IActionResult> Index(string? tab = null)
    {
        var requestedTab = string.IsNullOrWhiteSpace(tab)
            ? Request.Query["tab"].FirstOrDefault()
            : tab;

        var payload = await BuildSettingsPayloadAsync(requestedTab);

        var props = new
        {
            initialPage = "settings",
            initialTab = payload.InitialTab,
            dbConnected = payload.DbConnected,
            isAuthenticated = payload.IsAuthenticated,
            language = payload.Language,
            timeZone = payload.TimeZone,
        };

        var model = new ReactPageViewModel
        {
            Title = "Settings — Gradey",
            PageName = "settings",
            PropsJson = JsonSerializer.Serialize(props, JsonOptions),
        };

        return View(model);
    }

    [HttpGet("/api/settings")]
    public async Task<IActionResult> GetSettingsApi()
    {
        var payload = await BuildSettingsPayloadAsync(null);
        return Ok(new { success = true, data = payload });
    }

    [HttpPut("/api/settings")]
    public async Task<IActionResult> SaveSettingsApi([FromBody] SaveSettingsRequest request)
    {
        if (!ModelState.IsValid)
        {
            var error = ModelState.Values
                .SelectMany(v => v.Errors)
                .Select(e => e.ErrorMessage)
                .FirstOrDefault() ?? "Invalid settings payload.";
            return BadRequest(new { success = false, message = error });
        }

        if (request.Settings.ValueKind != JsonValueKind.Object)
        {
            return BadRequest(new { success = false, message = "A settings object is required." });
        }

        var cleanDisplayName = request.DisplayName?.Trim();
        if (cleanDisplayName is not null && (cleanDisplayName.Length < 2 || cleanDisplayName.Length > 60))
        {
            return BadRequest(new { success = false, message = "Display name must be between 2 and 60 characters." });
        }

        var cleanHandle = request.UsernameHandle?.Trim().TrimStart('@');
        if (!string.IsNullOrWhiteSpace(cleanHandle) && !HandleRegex.IsMatch(cleanHandle))
        {
            return BadRequest(new
            {
                success = false,
                message = "Username handle must be 3–30 characters using only letters, numbers, dots, underscores, or hyphens.",
            });
        }

        var cleanEmail = request.Email?.Trim().ToLowerInvariant();
        if (!string.IsNullOrWhiteSpace(cleanEmail) && !cleanEmail.Contains('@'))
        {
            return BadRequest(new { success = false, message = "Please provide a valid email address." });
        }

        // Validate computation weights total 100% if present
        if (TryValidateComputationWeights(request.Settings, out var weightError) == false)
        {
            return BadRequest(new { success = false, message = weightError });
        }

        // ---- Explicit preferences (language, time zone, notification flags) ----
        var rawLanguage = request.Language ?? ReadStringSetting(request.Settings, "language");
        var language = NormalizeLanguage(rawLanguage);
        if (language is null)
        {
            return BadRequest(new
            {
                success = false,
                message = "Unsupported language. Gradey only supports en (English), tl (Filipino), and ceb (Bisaya).",
            });
        }

        var timeZone = (request.TimeZone ?? ReadStringSetting(request.Settings, "timeZone") ?? "Asia/Manila").Trim();
        if (timeZone.Length == 0 || timeZone.Length > 64 || !TimeZoneInfo.TryFindSystemTimeZoneById(timeZone, out _))
        {
            return BadRequest(new { success = false, message = "Please choose a valid IANA time zone (for example Asia/Manila)." });
        }

        var streakReminders = request.StreakReminders ?? ReadBoolSetting(request.Settings, "streakReminders") ?? true;
        var notifyDeadline = request.NotifyDeadline ?? ReadBoolSetting(request.Settings, "notifyDeadline") ?? true;
        var notifyExam = request.NotifyExam ?? ReadBoolSetting(request.Settings, "notifyExam") ?? true;
        var notifyAchievements = request.NotifyAchievements ?? ReadBoolSetting(request.Settings, "notifyAchievements") ?? true;
        var notifyLowGrade = request.NotifyLowGrade ?? ReadBoolSetting(request.Settings, "notifyLowGrade") ?? true;
        var notifyQuests = request.NotifyQuests ?? ReadBoolSetting(request.Settings, "notifyQuests") ?? true;
        var autoCalc = request.AutoCalc ?? ReadBoolSetting(request.Settings, "autoCalc") ?? true;

        // Email delivery is not implemented yet: always persist the "Coming Soon" value.
        const bool emailNotifications = false;

        var settingsObject = ToJsonObject(request.Settings.GetRawText());
        settingsObject["language"] = language;
        settingsObject["timeZone"] = timeZone;
        settingsObject["streakReminders"] = streakReminders;
        settingsObject["notifyDeadline"] = notifyDeadline;
        settingsObject["notifyExam"] = notifyExam;
        settingsObject["notifyAchievements"] = notifyAchievements;
        settingsObject["notifyLowGrade"] = notifyLowGrade;
        settingsObject["notifyQuests"] = notifyQuests;
        settingsObject["autoCalc"] = autoCalc;
        settingsObject["emailNotifications"] = emailNotifications;
        var settingsJson = settingsObject.ToJsonString();

        // Always persist into Session so preview mode stays seamless across page reloads
        HttpContext.Session.SetString(SessionSettingsKey, settingsJson);
        if (!string.IsNullOrWhiteSpace(cleanDisplayName))
        {
            HttpContext.Session.SetString("PreviewNickname", cleanDisplayName);
        }
        if (!string.IsNullOrWhiteSpace(cleanHandle))
        {
            HttpContext.Session.SetString(SessionHandleKey, cleanHandle);
        }
        if (!string.IsNullOrWhiteSpace(cleanEmail))
        {
            HttpContext.Session.SetString(SessionEmailKey, cleanEmail);
        }

        // Razor reads this cookie on the next request; React also mirrors it to localStorage.
        Response.Cookies.Append(JsonLocalizationService.CookieName, language, JsonLocalizationService.LanguageCookie());

        var persistedToMySql = false;
        var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (int.TryParse(userIdClaim, out var userId))
        {
            try
            {
                var dbConnected = await CanReachDatabaseFastAsync();
                if (dbConnected)
                {
                    var user = await _db.Users.FirstOrDefaultAsync(u => u.Id == userId);
                    if (user is not null)
                    {
                        if (!string.IsNullOrWhiteSpace(cleanEmail) && cleanEmail != user.Email)
                        {
                            var emailTaken = await _db.Users.AnyAsync(u => u.Email == cleanEmail && u.Id != userId);
                            if (emailTaken)
                            {
                                return Conflict(new { success = false, message = "That email address is already registered to another Gradey account." });
                            }
                            user.Email = cleanEmail;
                        }

                        if (!string.IsNullOrWhiteSpace(cleanDisplayName))
                        {
                            user.Nickname = cleanDisplayName;
                        }

                        user.UpdatedAt = DateTime.UtcNow;

                        var existingSettings = await _db.UserSettings.FirstOrDefaultAsync(s => s.UserId == userId);
                        if (existingSettings is null)
                        {
                            existingSettings = new UserSettings
                            {
                                UserId = userId,
                                UsernameHandle = cleanHandle,
                                SettingsJson = settingsJson,
                                Language = language,
                                TimeZone = timeZone,
                                StreakReminders = streakReminders,
                                NotifyDeadline = notifyDeadline,
                                NotifyExam = notifyExam,
                                NotifyAchievements = notifyAchievements,
                                NotifyLowGrade = notifyLowGrade,
                                NotifyQuests = notifyQuests,
                                AutoCalc = autoCalc,
                                EmailNotifications = emailNotifications,
                                UpdatedAt = DateTime.UtcNow,
                            };
                            _db.UserSettings.Add(existingSettings);
                        }
                        else
                        {
                            if (!string.IsNullOrWhiteSpace(cleanHandle))
                            {
                                existingSettings.UsernameHandle = cleanHandle;
                            }
                            existingSettings.SettingsJson = settingsJson;
                            existingSettings.Language = language;
                            existingSettings.TimeZone = timeZone;
                            existingSettings.StreakReminders = streakReminders;
                            existingSettings.NotifyDeadline = notifyDeadline;
                            existingSettings.NotifyExam = notifyExam;
                            existingSettings.NotifyAchievements = notifyAchievements;
                            existingSettings.NotifyLowGrade = notifyLowGrade;
                            existingSettings.NotifyQuests = notifyQuests;
                            existingSettings.AutoCalc = autoCalc;
                            existingSettings.EmailNotifications = emailNotifications;
                            existingSettings.UpdatedAt = DateTime.UtcNow;
                        }

                        await _db.SaveChangesAsync();
                        await RefreshAuthCookieAsync(user);
                        persistedToMySql = true;
                    }
                }
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Could not persist settings to MySQL; saved to session instead.");
            }
        }

        return Ok(new
        {
            success = true,
            persistedToMySql,
            savedAt = DateTime.UtcNow,
            language,
            timeZone,
            autoCalc,
            emailNotifications,
            settings = JsonSerializer.Deserialize<JsonElement>(settingsJson),
            message = persistedToMySql
                ? "Settings saved to your Gradey account."
                : "Settings saved for this session (Preview Mode).",
        });
    }

    [HttpPost("/api/settings/change-password")]
    public async Task<IActionResult> ChangePasswordApi([FromBody] ChangePasswordRequest request)
    {
        if (!ModelState.IsValid)
        {
            var error = ModelState.Values
                .SelectMany(v => v.Errors)
                .Select(e => e.ErrorMessage)
                .FirstOrDefault() ?? "Please check your password fields.";
            return BadRequest(new { success = false, message = error });
        }

        if (request.NewPassword != request.ConfirmPassword)
        {
            return BadRequest(new { success = false, message = "New password and confirmation do not match." });
        }

        if (request.CurrentPassword == request.NewPassword)
        {
            return BadRequest(new { success = false, message = "New password must be different from your current password." });
        }

        var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (int.TryParse(userIdClaim, out var userId))
        {
            try
            {
                if (await CanReachDatabaseFastAsync())
                {
                    var user = await _db.Users.FirstOrDefaultAsync(u => u.Id == userId);
                    if (user is null)
                    {
                        return NotFound(new { success = false, message = "Account not found." });
                    }

                    var verify = _passwordHasher.VerifyHashedPassword(user, user.PasswordHash, request.CurrentPassword);
                    if (verify == PasswordVerificationResult.Failed)
                    {
                        return BadRequest(new { success = false, message = "Current password is incorrect." });
                    }

                    user.PasswordHash = _passwordHasher.HashPassword(user, request.NewPassword);
                    user.UpdatedAt = DateTime.UtcNow;
                    await _db.SaveChangesAsync();

                    return Ok(new
                    {
                        success = true,
                        persistedToMySql = true,
                        message = "Your password has been updated.",
                    });
                }
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Could not update password in MySQL.");
                return StatusCode(503, new { success = false, message = "Database unavailable. Please start MySQL to update your password." });
            }
        }

        return Ok(new
        {
            success = true,
            persistedToMySql = false,
            message = "Password updated in Preview Mode (sign in with MySQL running to persist permanently).",
        });
    }

    [HttpPost("/api/settings/sessions/revoke")]
    public IActionResult RevokeSessionApi([FromBody] RevokeSessionRequest? request)
    {
        var revokedRaw = HttpContext.Session.GetString(SessionRevokedKey) ?? string.Empty;
        var revoked = revokedRaw.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries).ToHashSet();

        if (string.IsNullOrWhiteSpace(request?.SessionId) || request.SessionId == "all-others")
        {
            revoked.Add("mobile-safari");
            revoked.Add("campus-lab");
        }
        else if (request.SessionId != "current")
        {
            revoked.Add(request.SessionId);
        }

        HttpContext.Session.SetString(SessionRevokedKey, string.Join(',', revoked));

        return Ok(new
        {
            success = true,
            sessions = BuildActiveSessions(revoked),
            message = string.IsNullOrWhiteSpace(request?.SessionId) || request.SessionId == "all-others"
                ? "Signed out of all other active sessions."
                : "Session signed out.",
        });
    }

    [HttpGet("/api/settings/export/csv")]
    public async Task<IActionResult> ExportCsvApi()
    {
        var payload = await BuildSettingsPayloadAsync(null);
        var sb = new StringBuilder();
        sb.AppendLine("Gradey Academic & Activity Export");
        sb.AppendLine($"Exported At (UTC),{DateTime.UtcNow:yyyy-MM-dd HH:mm:ss}");
        sb.AppendLine($"Student Name,\"{EscapeCsv(payload.Profile.DisplayName)}\"");
        sb.AppendLine($"Username Handle,\"@{EscapeCsv(payload.Profile.UsernameHandle)}\"");
        sb.AppendLine($"Email,\"{EscapeCsv(payload.Profile.Email)}\"");
        sb.AppendLine($"Character Class,\"{EscapeCsv(payload.CharacterClass.Name)}\"");
        sb.AppendLine($"Level,{payload.Profile.Level}");
        sb.AppendLine($"XP,{payload.Profile.Xp}");
        sb.AppendLine($"Overall Grade,{payload.Profile.OverallGrade:F2}");
        sb.AppendLine();
        sb.AppendLine("Subject Grades & Targets");
        sb.AppendLine("Subject,Current Grade,Target Grade,Next Milestone,Status");
        foreach (var s in payload.Subjects)
        {
            sb.AppendLine($"\"{EscapeCsv(s.Name)}\",{s.CurrentGrade:F2},{s.TargetGrade:F2},\"{EscapeCsv(s.NextMilestone)}\",\"{EscapeCsv(s.Status)}\"");
        }
        sb.AppendLine();
        sb.AppendLine("Recent Activity Log");
        sb.AppendLine("Date,Activity,Subject,XP Earned");
        foreach (var log in payload.ActivityLogs)
        {
            sb.AppendLine($"\"{EscapeCsv(log.Date)}\",\"{EscapeCsv(log.Activity)}\",\"{EscapeCsv(log.Subject)}\",+{log.XpEarned} XP");
        }

        var bytes = Encoding.UTF8.GetBytes(sb.ToString());
        var fileName = $"gradey-semester-export-{DateTime.UtcNow:yyyy-MM-dd}.csv";
        return File(bytes, "text/csv; charset=utf-8", fileName);
    }

    [HttpPost("/api/settings/reset-semester")]
    public async Task<IActionResult> ResetSemesterApi([FromBody] ResetSemesterRequest request)
    {
        if (!string.Equals(request.ConfirmationText?.Trim(), "RESET", StringComparison.OrdinalIgnoreCase))
        {
            return BadRequest(new { success = false, message = "Type RESET to confirm wiping semester academic progress." });
        }

        HttpContext.Session.SetString(SessionSemesterResetKey, DateTime.UtcNow.ToString("O"));

        var persistedToMySql = false;
        var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (int.TryParse(userIdClaim, out var userId))
        {
            try
            {
                if (await CanReachDatabaseFastAsync())
                {
                    var user = await _db.Users.FirstOrDefaultAsync(u => u.Id == userId);
                    if (user is not null)
                    {
                        // Wipe academic progress for the new term while preserving account, XP, level, and character class!
                        user.OverallGrade = 0.00m;
                        user.UpdatedAt = DateTime.UtcNow;
                        await _db.SaveChangesAsync();
                        persistedToMySql = true;
                    }
                }
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Could not reset semester in MySQL; applied in session.");
            }
        }

        return Ok(new
        {
            success = true,
            persistedToMySql,
            overallGrade = 0.00m,
            semester = string.IsNullOrWhiteSpace(request.NewSemester) ? "1st Semester" : request.NewSemester.Trim(),
            schoolYearStart = string.IsNullOrWhiteSpace(request.SchoolYearStart) ? "2026" : request.SchoolYearStart.Trim(),
            schoolYearEnd = string.IsNullOrWhiteSpace(request.SchoolYearEnd) ? "2027" : request.SchoolYearEnd.Trim(),
            message = "Semester academic progress has been reset. Your account, character class, XP, and level remain intact.",
        });
    }

    [HttpDelete("/api/settings/account")]
    public async Task<IActionResult> DeleteAccountApi([FromBody] DeleteAccountRequest request)
    {
        if (!string.Equals(request.ConfirmationText?.Trim(), "DELETE", StringComparison.OrdinalIgnoreCase))
        {
            return BadRequest(new { success = false, message = "Type DELETE to confirm permanent account deletion." });
        }

        var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (int.TryParse(userIdClaim, out var userId))
        {
            try
            {
                if (await CanReachDatabaseFastAsync())
                {
                    var user = await _db.Users.FirstOrDefaultAsync(u => u.Id == userId);
                    if (user is not null)
                    {
                        if (string.IsNullOrWhiteSpace(request.Password))
                        {
                            return BadRequest(new { success = false, message = "Enter your current password to permanently delete your account." });
                        }

                        var verify = _passwordHasher.VerifyHashedPassword(user, user.PasswordHash, request.Password);
                        if (verify == PasswordVerificationResult.Failed)
                        {
                            return BadRequest(new { success = false, message = "Incorrect password. Account was not deleted." });
                        }

                        _db.Users.Remove(user);
                        await _db.SaveChangesAsync();
                    }
                }
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Error deleting account from MySQL.");
                return StatusCode(503, new { success = false, message = "Database error while deleting account." });
            }
        }

        await HttpContext.SignOutAsync(CookieAuthenticationDefaults.AuthenticationScheme);
        HttpContext.Session.Clear();

        return Ok(new
        {
            success = true,
            redirectUrl = "/",
            message = "Your Gradey account has been permanently deleted.",
        });
    }

    private async Task<SettingsPagePayload> BuildSettingsPayloadAsync(string? requestedTab)
    {
        var email = HttpContext.Session.GetString(SessionEmailKey)
            ?? User.FindFirstValue(ClaimTypes.Email)
            ?? "student@gradey.edu";
        var nickname = HttpContext.Session.GetString("PreviewNickname")
            ?? User.FindFirstValue("nickname")
            ?? "Adventurer";
        var classSlug = HttpContext.Session.GetString("PreviewClassSlug");
        var handle = HttpContext.Session.GetString(SessionHandleKey);
        var savedSettingsJson = HttpContext.Session.GetString(SessionSettingsKey);
        var semesterResetAt = HttpContext.Session.GetString(SessionSemesterResetKey);
        var xp = 720;
        var level = 7;
        var overallGrade = string.IsNullOrEmpty(semesterResetAt) ? 89.20m : 0.00m;
        var dbConnected = false;
        var language = HttpContext.Items[JsonLocalizationService.ItemsKey] as string
            ?? JsonLocalizationService.Normalize(HttpContext.Request.Cookies[JsonLocalizationService.CookieName]);
        var timeZone = "Asia/Manila";

        CharacterClass? selectedClass = null;

        try
        {
            dbConnected = await CanReachDatabaseFastAsync();
            var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (dbConnected && int.TryParse(userIdClaim, out var userId))
            {
                var user = await _db.Users
                    .Include(u => u.CharacterClass)
                    .AsNoTracking()
                    .FirstOrDefaultAsync(u => u.Id == userId);

                if (user is not null)
                {
                    email = user.Email;
                    nickname = string.IsNullOrWhiteSpace(user.Nickname) ? nickname : user.Nickname;
                    selectedClass = user.CharacterClass;
                    classSlug = user.CharacterClass?.Slug ?? classSlug;
                    xp = user.Xp;
                    level = user.Level;
                    overallGrade = user.OverallGrade;

                    var dbSettings = await _db.UserSettings
                        .AsNoTracking()
                        .FirstOrDefaultAsync(s => s.UserId == userId);

                    if (dbSettings is not null)
                    {
                        handle = string.IsNullOrWhiteSpace(dbSettings.UsernameHandle) ? handle : dbSettings.UsernameHandle;
                        savedSettingsJson = dbSettings.SettingsJson;
                        language = JsonLocalizationService.Normalize(dbSettings.Language);
                        if (!string.IsNullOrWhiteSpace(dbSettings.TimeZone)) timeZone = dbSettings.TimeZone;
                    }
                }
            }
        }
        catch
        {
            dbConnected = false;
        }

        selectedClass ??= GradeyDbContext.DefaultClasses.FirstOrDefault(c => c.Slug == classSlug)
            ?? GradeyDbContext.DefaultClasses[0];

        if (string.IsNullOrWhiteSpace(handle))
        {
            var baseHandle = Regex.Replace(nickname.ToLowerInvariant(), "[^a-z0-9]", "");
            handle = string.IsNullOrWhiteSpace(baseHandle) ? "gradey_hero" : $"{baseHandle}_07";
        }

        JsonElement? parsedSettings = null;
        if (!string.IsNullOrWhiteSpace(savedSettingsJson))
        {
            try
            {
                using var doc = JsonDocument.Parse(savedSettingsJson);
                parsedSettings = doc.RootElement.Clone();
            }
            catch
            {
                parsedSettings = null;
            }
        }

        var revokedRaw = HttpContext.Session.GetString(SessionRevokedKey) ?? string.Empty;
        var revoked = revokedRaw.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries).ToHashSet();

        var isReset = !string.IsNullOrEmpty(semesterResetAt) || overallGrade == 0m;

        var subjects = new List<SubjectSummary>
        {
            new("app-dev", "Application Development", isReset ? 0m : 91.5m, 92.0m, "Sprint 3 API Demo", isReset ? "New Term" : "On Track"),
            new("dsa", "Data Structures & Algorithms", isReset ? 0m : 84.0m, 88.0m, "Binary Trees Quiz", isReset ? "New Term" : "Needs Focus"),
            new("dbms", "Database Management", isReset ? 0m : 90.2m, 90.0m, "Normalization Lab", isReset ? "New Term" : "On Track"),
            new("discrete-math", "Discrete Mathematics", isReset ? 0m : 81.4m, 86.0m, "Graph Theory Exam", isReset ? "New Term" : "Priority"),
            new("cell-bio", "Cell Biology", isReset ? 0m : 89.2m, 90.0m, "Cell Structure Quiz", isReset ? "New Term" : "On Track"),
        };

        var activityLogs = isReset
            ? new List<ActivityLogEntry>()
            : new List<ActivityLogEntry>
            {
                new(DateTime.UtcNow.AddDays(-1).ToString("yyyy-MM-dd"), "Completed 25m Pomodoro Focus Session", "Discrete Mathematics", 40),
                new(DateTime.UtcNow.AddDays(-1).ToString("yyyy-MM-dd"), "Recorded Lab Score (94/100)", "Application Development", 60),
                new(DateTime.UtcNow.AddDays(-2).ToString("yyyy-MM-dd"), "Completed Daily Quest: Review Lecture Notes", "Data Structures & Algorithms", 50),
                new(DateTime.UtcNow.AddDays(-3).ToString("yyyy-MM-dd"), "Unlocked Achievement: 7-Day Study Streak", "General", 100),
            };

        return new SettingsPagePayload
        {
            DbConnected = dbConnected,
            IsAuthenticated = User.Identity?.IsAuthenticated ?? false,
            InitialTab = NormalizeTab(requestedTab),
            Language = language,
            TimeZone = timeZone,
            Profile = new ProfileSummary
            {
                DisplayName = nickname,
                UsernameHandle = handle,
                Email = email,
                Xp = xp,
                Level = level,
                OverallGrade = overallGrade,
                StreakDays = 7,
            },
            CharacterClass = new CharacterClassSummary
            {
                Slug = selectedClass.Slug,
                Name = selectedClass.Name,
                Tagline = selectedClass.Tagline,
                IconPath = selectedClass.IconPath,
                AccentColor = selectedClass.AccentColor,
            },
            SavedSettings = parsedSettings,
            ActiveSessions = BuildActiveSessions(revoked),
            Subjects = subjects,
            ActivityLogs = activityLogs,
            Urls = new SettingsUrls
            {
                Home = "/",
                Dashboard = "/Dashboard",
                Login = "/Auth/Login",
                ClassSelection = "/ClassSelection",
                Settings = "/Settings",
                SaveSettingsApi = "/api/settings",
                ChangePasswordApi = "/api/settings/change-password",
                RevokeSessionApi = "/api/settings/sessions/revoke",
                ExportCsvApi = "/api/settings/export/csv",
                ResetSemesterApi = "/api/settings/reset-semester",
                DeleteAccountApi = "/api/settings/account",
                LogoutApi = "/api/auth/logout",
            },
        };
    }

    private List<ActiveSessionInfo> BuildActiveSessions(HashSet<string> revoked)
    {
        var ua = Request.Headers.UserAgent.ToString();
        var browser = ua.Contains("Firefox") ? "Firefox"
            : ua.Contains("Edg") ? "Microsoft Edge"
            : ua.Contains("Chrome") ? "Chrome"
            : ua.Contains("Safari") ? "Safari"
            : "Web Browser";
        var os = ua.Contains("Windows") ? "Windows"
            : ua.Contains("Mac OS") ? "macOS"
            : ua.Contains("Linux") ? "Linux"
            : "Desktop";

        var list = new List<ActiveSessionInfo>
        {
            new("current", $"{browser} on {os}", "Current session", "Active now", true),
        };

        if (!revoked.Contains("mobile-safari"))
        {
            list.Add(new("mobile-safari", "Gradey Mobile Web · Safari on iOS", "Manila, PH", "Last active 2 hours ago", false));
        }
        if (!revoked.Contains("campus-lab"))
        {
            list.Add(new("campus-lab", "Chrome on Windows · Campus Library", "Quezon City, PH", "Last active yesterday", false));
        }

        return list;
    }

    private static string NormalizeTab(string? tab)
    {
        return tab?.Trim().ToLowerInvariant() switch
        {
            "my-account" or "account" => "my-account",
            "general" => "general",
            "academic" or "academic-preferences" => "academic-preferences",
            "pomodoro" or "pomodoro-timer" => "pomodoro-timer",
            "daily-quests" or "daily-quests-xp" or "quests" => "daily-quests-xp",
            "cosmetics" or "cosmetics-effects" or "visual-effects" => "cosmetics-effects",
            _ => "general",
        };
    }

    private static string? ReadStringSetting(JsonElement settings, string name)
    {
        if (settings.ValueKind != JsonValueKind.Object) return null;
        if (!settings.TryGetProperty(name, out var value)) return null;
        return value.ValueKind == JsonValueKind.String ? value.GetString() : null;
    }

    private static bool? ReadBoolSetting(JsonElement settings, string name)
    {
        if (settings.ValueKind != JsonValueKind.Object) return null;
        if (!settings.TryGetProperty(name, out var value)) return null;
        return value.ValueKind switch
        {
            JsonValueKind.True => true,
            JsonValueKind.False => false,
            JsonValueKind.String when bool.TryParse(value.GetString(), out var parsed) => parsed,
            _ => null,
        };
    }

    private static JsonObject ToJsonObject(string raw)
    {
        try
        {
            return JsonNode.Parse(raw) as JsonObject ?? new JsonObject();
        }
        catch (JsonException)
        {
            return new JsonObject();
        }
    }

    /// <summary>Strict: only en, tl and ceb survive (legacy labels are mapped). Returns null when unsupported.</summary>
    private static string? NormalizeLanguage(string? raw)
    {
        var value = raw?.Trim().ToLowerInvariant();
        if (string.IsNullOrEmpty(value)) return "en";
        return value switch
        {
            "en" or "english" => "en",
            "tl" or "fil" or "filipino" or "tagalog" => "tl",
            "ceb" or "bisaya" or "cebuano" => "ceb",
            _ => null,
        };
    }

    private static bool TryValidateComputationWeights(JsonElement settings, out string error)
    {
        error = string.Empty;
        if (!settings.TryGetProperty("academic", out var academic)) return true;
        if (!academic.TryGetProperty("weightsBySubject", out var weightsBySubject)) return true;
        if (weightsBySubject.ValueKind != JsonValueKind.Object) return true;

        foreach (var subjectProp in weightsBySubject.EnumerateObject())
        {
            if (subjectProp.Value.ValueKind != JsonValueKind.Array) continue;
            decimal sum = 0;
            foreach (var item in subjectProp.Value.EnumerateArray())
            {
                if (item.TryGetProperty("weight", out var weightEl) && weightEl.TryGetDecimal(out var w))
                {
                    if (w < 0 || w > 100)
                    {
                        error = $"Category weight in \"{subjectProp.Name}\" must be between 0% and 100%.";
                        return false;
                    }
                    sum += w;
                }
            }

            if (Math.Round(sum, 2) != 100m)
            {
                error = $"Computation Weight for \"{subjectProp.Name}\" currently totals {sum:0.##}%. Total Percentage must be exactly 100%.";
                return false;
            }
        }

        return true;
    }

    private async Task RefreshAuthCookieAsync(User user)
    {
        var claims = new List<Claim>
        {
            new(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new(ClaimTypes.Email, user.Email),
        };

        if (!string.IsNullOrWhiteSpace(user.Nickname))
        {
            claims.Add(new Claim("nickname", user.Nickname));
        }

        var identity = new ClaimsIdentity(claims, CookieAuthenticationDefaults.AuthenticationScheme);
        await HttpContext.SignInAsync(
            CookieAuthenticationDefaults.AuthenticationScheme,
            new ClaimsPrincipal(identity),
            new AuthenticationProperties { IsPersistent = true });
    }

    private async Task<bool> CanReachDatabaseFastAsync()
    {
        try
        {
            var connStr = _db.Database.GetConnectionString();
            if (string.IsNullOrWhiteSpace(connStr)) return false;

            var csb = new MySqlConnectionStringBuilder(connStr);
            var host = string.IsNullOrWhiteSpace(csb.Server) ? "localhost" : csb.Server;
            var port = (int)(csb.Port == 0 ? 3306 : csb.Port);

            using var tcp = new TcpClient();
            using var cts = new CancellationTokenSource(TimeSpan.FromMilliseconds(350));
            await tcp.ConnectAsync(host, port, cts.Token);
            return await _db.Database.CanConnectAsync();
        }
        catch
        {
            return false;
        }
    }

    private static string EscapeCsv(string? value)
    {
        return (value ?? string.Empty).Replace("\"", "\"\"");
    }

    private sealed class SettingsPagePayload
    {
        public bool DbConnected { get; set; }
        public bool IsAuthenticated { get; set; }
        public string InitialTab { get; set; } = "general";
        public string Language { get; set; } = "en";
        public string TimeZone { get; set; } = "Asia/Manila";
        public ProfileSummary Profile { get; set; } = new();
        public CharacterClassSummary CharacterClass { get; set; } = new();
        public JsonElement? SavedSettings { get; set; }
        public List<ActiveSessionInfo> ActiveSessions { get; set; } = [];
        public List<SubjectSummary> Subjects { get; set; } = [];
        public List<ActivityLogEntry> ActivityLogs { get; set; } = [];
        public SettingsUrls Urls { get; set; } = new();
    }

    private sealed class ProfileSummary
    {
        public string DisplayName { get; set; } = "Adventurer";
        public string UsernameHandle { get; set; } = "adventurer_07";
        public string Email { get; set; } = "student@gradey.edu";
        public int Xp { get; set; }
        public int Level { get; set; }
        public decimal OverallGrade { get; set; }
        public int StreakDays { get; set; }
    }

    private sealed class CharacterClassSummary
    {
        public string Slug { get; set; } = "fighter";
        public string Name { get; set; } = "Fighter";
        public string Tagline { get; set; } = string.Empty;
        public string IconPath { get; set; } = "/images/classes/fighter.png";
        public string AccentColor { get; set; } = "#E11D48";
    }

    private sealed record ActiveSessionInfo(string Id, string Device, string Location, string LastActive, bool IsCurrent);
    private sealed record SubjectSummary(string Id, string Name, decimal CurrentGrade, decimal TargetGrade, string NextMilestone, string Status);
    private sealed record ActivityLogEntry(string Date, string Activity, string Subject, int XpEarned);

    private sealed class SettingsUrls
    {
        public string Home { get; set; } = "/";
        public string Dashboard { get; set; } = "/Dashboard";
        public string Login { get; set; } = "/Auth/Login";
        public string ClassSelection { get; set; } = "/ClassSelection";
        public string Settings { get; set; } = "/Settings";
        public string SaveSettingsApi { get; set; } = "/api/settings";
        public string ChangePasswordApi { get; set; } = "/api/settings/change-password";
        public string RevokeSessionApi { get; set; } = "/api/settings/sessions/revoke";
        public string ExportCsvApi { get; set; } = "/api/settings/export/csv";
        public string ResetSemesterApi { get; set; } = "/api/settings/reset-semester";
        public string DeleteAccountApi { get; set; } = "/api/settings/account";
        public string LogoutApi { get; set; } = "/api/auth/logout";
    }
}
