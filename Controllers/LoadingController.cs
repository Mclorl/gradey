using Gradey.Models.ViewModels;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Gradey.Controllers;

[AllowAnonymous]
public class LoadingController : Controller
{
    [HttpGet("/Loading")]
    public IActionResult Index(int? variant = null, string? to = null, int? durationMs = null) => Loading(variant, to, durationMs);

    [HttpGet("/Loading/Var1")]
    public IActionResult Var1(string? to = null, int? durationMs = null) => Loading(1, to, durationMs);

    [HttpGet("/Loading/Var2")]
    public IActionResult Var2(string? to = null, int? durationMs = null) => Loading(2, to, durationMs);

    private IActionResult Loading(int? variant, string? to, int? durationMs) => View("Index", new ReactPageViewModel
    {
        Title = "Getting Things Ready… — Gradey",
        Props = new PageProps
        {
            InitialPage = "loading",
            ForcedVariant = variant is 1 or 2 ? variant : null,
            RedirectTo = Url.IsLocalUrl(to) ? to : "/Home",
            DurationMs = durationMs is >= 800 and <= 15000 ? durationMs : 2800,
        },
    });
}
