using Gradey.Models.ViewModels;
using Gradey.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Gradey.Controllers;

[AllowAnonymous]
public class HomeController(IPageModelFactory pages) : Controller
{
    public async Task<IActionResult> Index(CancellationToken cancellation) =>
        View(await pages.CreateAsync(User, "Gradey — Make Every Grade Feel Like Progress", new PageProps { InitialPage = "landing" }, cancellation));

    [ResponseCache(NoStore = true)]
    public IActionResult Error() => View();
}
