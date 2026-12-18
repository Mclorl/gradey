using System.Net.Sockets;
using System.Security.Claims;
using System.Text.Json;
using Gradey.Data;
using Gradey.Models;
using Gradey.Models.Dtos;
using Gradey.Models.ViewModels;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MySqlConnector;

namespace Gradey.Controllers;

/// <summary>
/// Serves all authenticated & public Gradey MVC pages and provides MySQL-backed
/// workspace state persistence APIs with graceful Preview Mode fallback.
/// </summary>
public class PagesController : Controller
{
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
    };

    private readonly GradeyDbContext _db;
    private readonly ILogger<PagesController> _logger;

    public PagesController(GradeyDbContext db, ILogger<PagesController> logger)
    {
        _db = db;
        _logger = logger;
    }

    [HttpGet("/Home")]
    public Task<IActionResult> HomePage() => RenderAppPageAsync("home", "Home — Gradey");

    [HttpGet("/Journey")]
    public Task<IActionResult> Journey() => RenderAppPageAsync("journey", "Gradey Journey — Gradey");

    [HttpGet("/Profile")]
    public Task<IActionResult> Profile() => RenderAppPageAsync("profile", "Profile — Gradey");

    [HttpGet("/Achievements")]
    public Task<IActionResult> Achievements() => RenderAppPageAsync("achievements", "Achievements — Gradey");

    [HttpGet("/Grades")]
    public Task<IActionResult> Grades() => RenderAppPageAsync("grades", "Grades — Gradey");

    [HttpGet("/ManageSubjects")]
    [HttpGet("/Subjects")]
    public Task<IActionResult> ManageSubjects() => RenderAppPageAsync("manage", "Manage Subjects — Gradey");

    [HttpGet("/Customize")]
    public Task<IActionResult> Customize() => RenderAppPageAsync("customize", "Customize Character — Gradey");

    [HttpGet("/Friends")]
    [HttpGet("/Leaderboard")]
    public Task<IActionResult> Friends() => RenderAppPageAsync("friends", "Friends & Leaderboard — Gradey");

    [HttpGet("/Help")]
    public Task<IActionResult> Help() => RenderAppPageAsync("help", "Help & Support — Gradey");

    [HttpGet("/About")]
    public Task<IActionResult> About() => RenderAppPageAsync("about", "About Gradey — Gradey");

    private async Task<IActionResult> RenderAppPageAsync(string initialPage, string title)
    {
        var dbConnected = await CanReachDatabaseFastAsync();
        object? authUser = null;
        string? stateJson = null;

        var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (dbConnected && int.TryParse(userIdClaim, out var userId))
        {
            try
            {
                var user = await _db.Users
                    .Include(u => u.CharacterClass)
                    .AsNoTracking()
                    .FirstOrDefaultAsync(u => u.Id == userId);

                if (user is not null)
                {
                    var state = await _db.UserAppStates
                        .AsNoTracking()
                        .FirstOrDefaultAsync(s => s.UserId == userId);
                    stateJson = state?.StateJson;
                    var username = !string.IsNullOrWhiteSpace(state?.Username)
                        ? state.Username
                        : (User.FindFirstValue("username") ?? user.Email.Split('@')[0]);

                    authUser = new
                    {
                        id = user.Id.ToString(),
                        username,
                        email = user.Email,
                        nickname = user.Nickname,
                        classSlug = user.CharacterClass?.Slug,
                        xp = user.Xp,
                        level = user.Level,
                        createdAt = user.CreatedAt.ToString("O"),
                    };
                }
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Could not load server state for user {UserId}", userId);
            }
        }

        var props = new
        {
            initialPage,
            dbConnected,
            isAuthenticated = User.Identity?.IsAuthenticated ?? false,
            authUser,
            stateJson,
        };

        var model = new ReactPageViewModel
        {
            Title = title,
            PageName = initialPage,
            PropsJson = JsonSerializer.Serialize(props, JsonOptions),
        };

        return View("~/Views/Pages/Index.cshtml", model);
    }

    [HttpGet("/api/state")]
    public async Task<IActionResult> GetState()
    {
        var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!int.TryParse(userIdClaim, out var userId))
        {
            return Unauthorized(new { success = false, authenticated = false, sessionExpired = true });
        }

        if (!await CanReachDatabaseFastAsync())
        {
            return Ok(new { success = false, dbUnavailable = true });
        }

        var state = await _db.UserAppStates
            .AsNoTracking()
            .FirstOrDefaultAsync(s => s.UserId == userId);

        return Ok(new
        {
            success = true,
            stateJson = state?.StateJson,
            username = state?.Username,
            updatedAt = state?.UpdatedAt,
        });
    }

    [HttpPut("/api/state")]
    public async Task<IActionResult> SaveState([FromBody] SaveAppStateRequest request)
    {
        var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!int.TryParse(userIdClaim, out var userId))
        {
            // Login cookie is missing/expired. Say so (401) instead of "success", so the app
            // knows this save did NOT reach the database and can ask the user to sign in again.
            return Unauthorized(new { success = false, persisted = false, sessionExpired = true });
        }

        if (!await CanReachDatabaseFastAsync())
        {
            return StatusCode(503, new { success = false, persisted = false, dbUnavailable = true });
        }

        try
        {
            var user = await _db.Users.FirstOrDefaultAsync(u => u.Id == userId);
            if (user is null) return NotFound(new { success = false });

            if (!string.IsNullOrWhiteSpace(request.DisplayName))
                user.Nickname = request.DisplayName.Trim()[..Math.Min(60, request.DisplayName.Trim().Length)];

            if (!string.IsNullOrWhiteSpace(request.ClassSlug))
            {
                var cls = await _db.CharacterClasses.FirstOrDefaultAsync(c => c.Slug == request.ClassSlug.Trim().ToLowerInvariant());
                if (cls is not null) user.CharacterClassId = cls.Id;
            }

            user.Xp = Math.Max(0, request.Xp);
            user.Level = Math.Max(0, request.Level);
            if (request.OverallGrade.HasValue)
                user.OverallGrade = Math.Clamp(request.OverallGrade.Value, 0m, 100m);
            user.UpdatedAt = DateTime.UtcNow;

            var existing = await _db.UserAppStates.FirstOrDefaultAsync(s => s.UserId == userId);
            if (existing is null)
            {
                _db.UserAppStates.Add(new UserAppState
                {
                    UserId = userId,
                    Username = request.Username?.Trim() ?? User.FindFirstValue("username") ?? user.Email.Split('@')[0],
                    StateJson = string.IsNullOrWhiteSpace(request.StateJson) ? "{}" : request.StateJson,
                    UpdatedAt = DateTime.UtcNow,
                });
            }
            else
            {
                if (!string.IsNullOrWhiteSpace(request.Username))
                    existing.Username = request.Username.Trim();
                existing.StateJson = string.IsNullOrWhiteSpace(request.StateJson) ? "{}" : request.StateJson;
                existing.UpdatedAt = DateTime.UtcNow;
            }

            await _db.SaveChangesAsync();
            return Ok(new { success = true, persisted = true });
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Could not save user app state to MySQL.");
            return StatusCode(503, new { success = false, persisted = false, dbUnavailable = true });
        }
    }

    [HttpGet("/api/directory")]
    public async Task<IActionResult> Directory()
    {
        if (!await CanReachDatabaseFastAsync())
        {
            return Ok(new { success = false, dbUnavailable = true, users = Array.Empty<object>() });
        }

        try
        {
            var users = await _db.Users
                .Include(u => u.CharacterClass)
                .AsNoTracking()
                .ToListAsync();

            var states = await _db.UserAppStates
                .AsNoTracking()
                .ToDictionaryAsync(s => s.UserId);

            var payload = users.Select(u =>
            {
                states.TryGetValue(u.Id, out var st);
                return new
                {
                    id = u.Id.ToString(),
                    username = !string.IsNullOrWhiteSpace(st?.Username) ? st.Username : u.Email.Split('@')[0],
                    displayName = string.IsNullOrWhiteSpace(u.Nickname) ? u.Email.Split('@')[0] : u.Nickname,
                    classId = u.CharacterClass?.Slug ?? "mage",
                    xp = u.Xp,
                    level = u.Level,
                    stateJson = st?.StateJson,
                    updatedAt = u.UpdatedAt.ToString("O"),
                };
            });

            return Ok(new { success = true, users = payload });
        }
        catch
        {
            return Ok(new { success = false, dbUnavailable = true, users = Array.Empty<object>() });
        }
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
            using var cts = new CancellationTokenSource(TimeSpan.FromMilliseconds(300));
            await tcp.ConnectAsync(host, port, cts.Token);
            return await _db.Database.CanConnectAsync();
        }
        catch
        {
            return false;
        }
    }
}
