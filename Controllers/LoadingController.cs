using System.Text.Json;
using Gradey.Models.ViewModels;
using Microsoft.AspNetCore.Mvc;

namespace Gradey.Controllers;

public class LoadingController : Controller
{
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
    };

    [HttpGet("/Loading")]
    public IActionResult Index(int? variant = null, string? to = null, int? durationMs = null)
    {
        return RenderLoading(variant, to, durationMs);
    }

    [HttpGet("/Loading/Var1")]
    public IActionResult Var1(string? to = null, int? durationMs = null)
    {
        return RenderLoading(1, to, durationMs);
    }

    [HttpGet("/Loading/Var2")]
    public IActionResult Var2(string? to = null, int? durationMs = null)
    {
        return RenderLoading(2, to, durationMs);
    }

    private IActionResult RenderLoading(int? variant, string? to, int? durationMs)
    {
        var safeTarget = !string.IsNullOrWhiteSpace(to) && Url.IsLocalUrl(to)
            ? to
            : "/Dashboard";

        var props = new
        {
            forcedVariant = variant is 1 or 2 ? variant : (int?)null,
            redirectTo = safeTarget,
            durationMs = durationMs is >= 800 and <= 15000 ? durationMs.Value : 2800,
            nickname = HttpContext.Session.GetString("PreviewNickname"),
            urls = new
            {
                var1 = "/Loading/Var1",
                var2 = "/Loading/Var2",
                dashboard = "/Dashboard",
                classSelection = "/ClassSelection",
                home = "/",
            },
        };

        var title = variant switch
        {
            1 => "Loading (Variant 1) — Gradey",
            2 => "Loading (Variant 2) — Gradey",
            _ => "Getting Things Ready… — Gradey",
        };

        var model = new ReactPageViewModel
        {
            Title = title,
            PageName = "loading",
            PropsJson = JsonSerializer.Serialize(props, JsonOptions),
        };

        return View("Index", model);
    }
}
