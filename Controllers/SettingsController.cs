using System.Text;
using Gradey.Models.Dtos;
using Gradey.Models.ViewModels;
using Gradey.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Gradey.Controllers;

/// <summary>The Settings page, and the account actions on it.</summary>
[Authorize]
public class SettingsController(
    IAccountService accounts,
    IPasswordService passwords,
    ISessionService sessions,
    ISignInService signIn,
    ICsvExportService export,
    IPageModelFactory pages,
    TimeProvider time) : Controller
{
    [HttpGet("/Settings")]
    [HttpGet("/Settings/{tab}")]
    public async Task<IActionResult> Index(string? tab, CancellationToken cancellation) =>
        View(await pages.CreateAsync(User, "Settings — Gradey", new PageProps { InitialPage = "settings", InitialTab = tab }, cancellation));

    // ---------- Account ----------

    [HttpPut("/api/settings/account")]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> UpdateAccount([FromBody] UpdateAccountRequest request, CancellationToken cancellation)
    {
        if (!ModelState.IsValid) return this.InvalidModel();

        var result = await accounts.UpdateAsync(User.GetUserId(), request, cancellation);
        return result.User is null ? Conflict(new { message = result.Error }) : Ok(AccountDto.From(result.User));
    }

    [HttpPost("/api/settings/password")]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> ChangePassword([FromBody] ChangePasswordRequest request, CancellationToken cancellation)
    {
        if (!ModelState.IsValid) return this.InvalidModel();
        if (request.NewPassword == request.CurrentPassword)
        {
            return BadRequest(new { message = "New password must be different from your current password." });
        }

        var user = (await accounts.GetAsync(User.GetUserId(), cancellation))!;
        var check = passwords.Check(user, request.CurrentPassword);
        if (!check.Succeeded) return WrongPassword(check);

        // Whoever else knew the old password should not stay signed in.
        await accounts.ChangePasswordAsync(user, request.NewPassword, cancellation);
        await sessions.EndOthersAsync(user.Id, User.GetSessionId(), cancellation);
        return Ok(new { changed = true });
    }

    [HttpDelete("/api/settings/account")]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> DeleteAccount([FromBody] DeleteAccountRequest request, CancellationToken cancellation)
    {
        if (!ModelState.IsValid) return this.InvalidModel();

        var user = (await accounts.GetAsync(User.GetUserId(), cancellation))!;
        var check = passwords.Check(user, request.Password);
        if (!check.Succeeded) return WrongPassword(check);

        await accounts.DeleteAsync(user.Id, cancellation);
        return Ok(new { csrfToken = await signIn.SignOutAsync(HttpContext) });
    }

    // ---------- Active sessions ----------

    [HttpGet("/api/settings/sessions")]
    public async Task<IActionResult> Sessions(CancellationToken cancellation)
    {
        var current = User.GetSessionId();
        var list = await sessions.ListAsync(User.GetUserId(), cancellation);
        return Ok(list.Select(s => new SessionDto(s.Id, s.Device, s.IpAddress, s.CreatedAt, s.LastSeenAt, s.Id == current))
            .OrderByDescending(s => s.IsCurrent));
    }

    [HttpDelete("/api/settings/sessions/{id:guid}")]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> EndSession(Guid id, CancellationToken cancellation)
    {
        await sessions.EndAsync(User.GetUserId(), id, cancellation);
        return await Sessions(cancellation);
    }

    [HttpDelete("/api/settings/sessions")]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> EndOtherSessions(CancellationToken cancellation)
    {
        await sessions.EndOthersAsync(User.GetUserId(), User.GetSessionId(), cancellation);
        return await Sessions(cancellation);
    }

    // ---------- Export ----------

    [HttpGet("/api/settings/export/csv")]
    public async Task<IActionResult> ExportCsv(CancellationToken cancellation)
    {
        var user = (await accounts.GetAsync(User.GetUserId(), cancellation))!;
        var csv = await export.BuildAsync(user.Id, cancellation);

        // Excel needs the byte order mark to read dashes and accents.
        byte[] file = [.. Encoding.UTF8.Preamble, .. Encoding.UTF8.GetBytes(csv)];
        return File(file, "text/csv; charset=utf-8", $"gradey-{user.Username}-{time.GetUtcNow():yyyy-MM-dd}.csv");
    }

    private IActionResult WrongPassword(PasswordCheck check) => check.Attempts.IsLocked
        ? this.TooManyAttempts(check.Attempts)
        : BadRequest(new { message = "Incorrect password.", attemptsRemaining = check.Attempts.AttemptsRemaining });
}
