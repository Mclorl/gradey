using Gradey.Models.Dtos;
using Gradey.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Gradey.Controllers;

/// <summary>Loads and saves the signed-in student's subjects, grades, tasks and journeys.</summary>
[Authorize]
[Route("api/state")]
public class WorkspaceController(IWorkspaceService workspaces) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> Load(CancellationToken cancellation) =>
        Ok(await workspaces.LoadAsync(User.GetUserId(), cancellation));

    [HttpPut]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Save([FromBody] WorkspaceDto workspace, CancellationToken cancellation)
    {
        if (!ModelState.IsValid) return this.InvalidModel();

        await workspaces.SaveAsync(User.GetUserId(), workspace, cancellation);
        return Ok(new { saved = true });
    }
}
