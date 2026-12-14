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
            initialPage = "landing",
            isAuthenticated,
            email = User.FindFirstValue(ClaimTypes.Email),
            nickname = User.FindFirstValue("nickname") ?? HttpContext.Session.GetString("PreviewNickname"),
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
