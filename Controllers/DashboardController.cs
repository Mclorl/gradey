using System.Security.Claims;
using System.Text.Json;
using Gradey.Data;
using Gradey.Models;
using Gradey.Models.ViewModels;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Gradey.Controllers;

public class DashboardController : Controller
{
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
    };

    private readonly GradeyDbContext _db;

    public DashboardController(GradeyDbContext db)
    {
        _db = db;
    }

    [HttpGet("/Dashboard")]
    public async Task<IActionResult> Index()
    {
        var email = User.FindFirstValue(ClaimTypes.Email);
        var nickname = HttpContext.Session.GetString("PreviewNickname") ?? User.FindFirstValue("nickname");
        var classSlug = HttpContext.Session.GetString("PreviewClassSlug");
        var xp = 720;
        var level = 7;
        var overallGrade = 89.2m;
        var dbConnected = false;

        CharacterClass? selectedClass = null;

        try
        {
            dbConnected = await _db.Database.CanConnectAsync();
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
                    nickname = user.Nickname ?? nickname;
                    selectedClass = user.CharacterClass;
                    classSlug = user.CharacterClass?.Slug ?? classSlug;
                    xp = user.Xp;
                    level = user.Level;
                    overallGrade = user.OverallGrade;
                }
            }
        }
        catch
        {
            dbConnected = false;
        }

        selectedClass ??= GradeyDbContext.DefaultClasses.FirstOrDefault(c => c.Slug == classSlug)
            ?? GradeyDbContext.DefaultClasses[0];

        var props = new
        {
            dbConnected,
            isAuthenticated = User.Identity?.IsAuthenticated ?? false,
            email,
            nickname = string.IsNullOrWhiteSpace(nickname) ? "Adventurer" : nickname,
            xp,
            level,
            overallGrade,
            characterClass = new
            {
                selectedClass.Slug,
                selectedClass.Name,
                selectedClass.Tagline,
                selectedClass.IconPath,
                selectedClass.AccentColor,
            },
            urls = new
            {
                home = "/",
                login = "/Auth/Login",
                register = "/Auth/Register",
                classSelection = "/ClassSelection",
                loadingAuto = "/Loading?to=/Dashboard",
                loadingVar1 = "/Loading/Var1?to=/Dashboard",
                loadingVar2 = "/Loading/Var2?to=/Dashboard",
                settings = "/Settings",
                logoutApi = "/api/auth/logout",
            },
        };

        var model = new ReactPageViewModel
        {
            Title = "Learning Space Ready — Gradey",
            PageName = "dashboard",
            PropsJson = JsonSerializer.Serialize(props, JsonOptions),
        };

        return View(model);
    }
}
