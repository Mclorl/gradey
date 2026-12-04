using System.Security.Claims;
using System.Text.Json;
using Gradey.Data;
using Gradey.Models;
using Gradey.Models.Dtos;
using Gradey.Models.ViewModels;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Gradey.Controllers;

public class ClassSelectionController : Controller
{
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
    };

    private readonly GradeyDbContext _db;
    private readonly ILogger<ClassSelectionController> _logger;

    public ClassSelectionController(GradeyDbContext db, ILogger<ClassSelectionController> logger)
    {
        _db = db;
        _logger = logger;
    }

    [HttpGet("/ClassSelection")]
    public async Task<IActionResult> Index()
    {
        IReadOnlyList<CharacterClass> classes;
        string? initialNickname = HttpContext.Session.GetString("PreviewNickname");
        string? initialClassSlug = HttpContext.Session.GetString("PreviewClassSlug");
        var dbConnected = true;

        try
        {
            classes = await _db.CharacterClasses
                .AsNoTracking()
                .OrderBy(c => c.DisplayOrder)
                .ToListAsync();

            if (classes.Count == 0)
            {
                classes = GradeyDbContext.DefaultClasses;
            }

            var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (int.TryParse(userIdClaim, out var userId))
            {
                var user = await _db.Users
                    .Include(u => u.CharacterClass)
                    .AsNoTracking()
                    .FirstOrDefaultAsync(u => u.Id == userId);

                if (user is not null)
                {
                    initialNickname = user.Nickname ?? initialNickname;
                    initialClassSlug = user.CharacterClass?.Slug ?? initialClassSlug;
                }
            }
        }
        catch (Exception ex)
        {
            _logger.LogWarning("Loading default classes because MySQL is unavailable: {Message}", ex.Message);
            classes = GradeyDbContext.DefaultClasses;
            dbConnected = false;
        }

        var props = new
        {
            dbConnected,
            isAuthenticated = User.Identity?.IsAuthenticated ?? false,
            initialNickname = initialNickname ?? string.Empty,
            initialClassSlug = initialClassSlug ?? string.Empty,
            classes = classes.Select(c => new
            {
                c.Id,
                c.Slug,
                c.Name,
                c.Tagline,
                c.IconPath,
                c.AccentColor,
            }),
            urls = new
            {
                saveApi = "/api/class-selection",
                home = Url.Action("Index", "Home") ?? "/",
                loading = Url.Action("Index", "Loading") ?? "/Loading",
            },
        };

        var model = new ReactPageViewModel
        {
            Title = "Choose Your Class — Gradey",
            PageName = "class-selection",
            PropsJson = JsonSerializer.Serialize(props, JsonOptions),
        };

        return View(model);
    }

    [HttpPost("/api/class-selection")]
    public async Task<IActionResult> SaveSelection([FromBody] ClassSelectionRequest request)
    {
        if (!ModelState.IsValid)
        {
            var error = ModelState.Values
                .SelectMany(v => v.Errors)
                .Select(e => e.ErrorMessage)
                .FirstOrDefault() ?? "Please enter a nickname and select a class.";
            return BadRequest(new { success = false, message = error });
        }

        var nickname = request.Nickname.Trim();
        var slug = request.ClassSlug.Trim().ToLowerInvariant();

        var fallbackClass = GradeyDbContext.DefaultClasses.FirstOrDefault(c => c.Slug == slug);
        if (fallbackClass is null)
        {
            return BadRequest(new { success = false, message = "Selected class is not valid." });
        }

        // Always store in session for immediate continuity across Loading -> Dashboard
        HttpContext.Session.SetString("PreviewNickname", nickname);
        HttpContext.Session.SetString("PreviewClassSlug", slug);

        var persistedToMySql = false;
        var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (int.TryParse(userIdClaim, out var userId))
        {
            try
            {
                var dbClass = await _db.CharacterClasses.FirstOrDefaultAsync(c => c.Slug == slug);
                var user = await _db.Users.FirstOrDefaultAsync(u => u.Id == userId);

                if (user is not null && dbClass is not null)
                {
                    user.Nickname = nickname;
                    user.CharacterClassId = dbClass.Id;
                    user.UpdatedAt = DateTime.UtcNow;
                    await _db.SaveChangesAsync();
                    persistedToMySql = true;

                    // Refresh cookie nickname claim
                    var claims = new List<Claim>
                    {
                        new(ClaimTypes.NameIdentifier, user.Id.ToString()),
                        new(ClaimTypes.Email, user.Email),
                        new("nickname", nickname),
                    };
                    var identity = new ClaimsIdentity(claims, CookieAuthenticationDefaults.AuthenticationScheme);
                    await HttpContext.SignInAsync(
                        CookieAuthenticationDefaults.AuthenticationScheme,
                        new ClaimsPrincipal(identity),
                        new AuthenticationProperties { IsPersistent = true });
                }
            }
            catch (Exception ex)
            {
                _logger.LogWarning("Could not persist class selection to MySQL yet: {Message}", ex.Message);
            }
        }

        return Ok(new
        {
            success = true,
            persistedToMySql,
            redirectUrl = "/Loading?to=/Dashboard",
        });
    }
}
