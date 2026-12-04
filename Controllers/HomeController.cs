using System.Security.Claims;
using System.Text.Json;
using Gradey.Models.ViewModels;
using Microsoft.AspNetCore.Mvc;

namespace Gradey.Controllers;

public class HomeController : Controller
{
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
    };

    public IActionResult Index()
    {
        var isAuthenticated = User.Identity?.IsAuthenticated ?? false;
        var props = new
        {
            isAuthenticated,
            email = User.FindFirstValue(ClaimTypes.Email),
            nickname = User.FindFirstValue("nickname") ?? HttpContext.Session.GetString("PreviewNickname"),
            urls = new
            {
                login = Url.Action("Login", "Auth") ?? "/Auth/Login",
                register = Url.Action("Register", "Auth") ?? "/Auth/Register",
                classSelection = Url.Action("Index", "ClassSelection") ?? "/ClassSelection",
                dashboard = Url.Action("Index", "Dashboard") ?? "/Dashboard",
            },
        };

        var model = new ReactPageViewModel
        {
            Title = "Gradey — Make Every Grade Feel Like Progress",
            PageName = "landing",
            PropsJson = JsonSerializer.Serialize(props, JsonOptions),
        };

        return View(model);
    }

    public IActionResult Error()
    {
        return RedirectToAction(nameof(Index));
    }
}
