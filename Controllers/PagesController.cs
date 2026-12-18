using Gradey.Models.ViewModels;
using Gradey.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Gradey.Controllers;

/// <summary>The pages behind the login. Each one is a Razor view that starts the React app on that page.</summary>
[Authorize]
public class PagesController(IPageModelFactory pages) : Controller
{
    [HttpGet("/Home")]
    [HttpGet("/Dashboard")]
    public Task<IActionResult> HomePage() => Page("home", "Home — Gradey");

    [HttpGet("/ClassSelection")]
    public Task<IActionResult> ClassSelection() => Page("class", "Choose Your Class — Gradey");

    [HttpGet("/Journey")]
    public Task<IActionResult> Journey() => Page("journey", "Gradey Journey — Gradey");

    [HttpGet("/Profile")]
    public Task<IActionResult> Profile() => Page("profile", "Profile — Gradey");

    [HttpGet("/Achievements")]
    public Task<IActionResult> Achievements() => Page("achievements", "Achievements — Gradey");

    [HttpGet("/Grades")]
    public Task<IActionResult> Grades() => Page("grades", "Grades — Gradey");

    [HttpGet("/ManageSubjects")]
    [HttpGet("/Subjects")]
    public Task<IActionResult> ManageSubjects() => Page("manage", "Manage Subjects — Gradey");

    [HttpGet("/Customize")]
    public Task<IActionResult> Customize() => Page("customize", "Customize Character — Gradey");

    [HttpGet("/Friends")]
    [HttpGet("/Leaderboard")]
    public Task<IActionResult> Friends() => Page("friends", "Friends & Leaderboard — Gradey");

    [HttpGet("/Help")]
    public Task<IActionResult> Help() => Page("help", "Help & Support — Gradey");

    [HttpGet("/About")]
    public Task<IActionResult> About() => Page("about", "About Gradey — Gradey");

    private async Task<IActionResult> Page(string name, string title) =>
        View("Index", await pages.CreateAsync(User, title, new PageProps { InitialPage = name }, HttpContext.RequestAborted));
}
