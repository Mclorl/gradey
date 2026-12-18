using Gradey.Models.Dtos;
using Gradey.Models.ViewModels;
using Gradey.Services;
using Microsoft.AspNetCore.Antiforgery;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Gradey.Controllers;

/// <summary>Signing up, logging in and logging out.</summary>
[AllowAnonymous]
public class AuthController(
    IAccountService accounts,
    IPasswordService passwords,
    ILoginAttemptLimiter limiter,
    ISignInService signIn,
    IWorkspaceService workspaces,
    IPageModelFactory pages,
    ILogger<AuthController> logger) : Controller
{
    [HttpGet("/Auth")]
    [HttpGet("/Auth/Login")]
    public Task<IActionResult> Login(string? returnUrl = null) => AuthPage("signin", "Log In — Gradey", returnUrl);

    [HttpGet("/Auth/SignUp")]
    [HttpGet("/Auth/Register")]
    public Task<IActionResult> Register(string? returnUrl = null) => AuthPage("signup", "Create an Account — Gradey", returnUrl);

    [HttpPost("/api/auth/register")]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> RegisterApi([FromBody] RegisterRequest request, CancellationToken cancellation)
    {
        if (!ModelState.IsValid) return this.InvalidModel();

        var result = await accounts.RegisterAsync(request, cancellation);
        if (result.User is null) return Conflict(new { message = result.Error });

        return await SignedInAsync(result.User, cancellation);
    }

    [HttpPost("/api/auth/login")]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> LoginApi([FromBody] LoginRequest request, CancellationToken cancellation)
    {
        if (!ModelState.IsValid) return this.InvalidModel();

        // Guesses also count against the address and the typed name, so trying many usernames is slowed down too.
        var address = $"ip:{HttpContext.Connection.RemoteIpAddress}";
        var name = $"id:{request.Email.Trim().TrimStart('@').ToLowerInvariant()}";
        var gate = limiter.Check(address, name);
        if (gate.IsLocked) return this.TooManyAttempts(gate);

        var user = await accounts.FindAsync(request.Email, cancellation);
        if (user is null)
        {
            var unknown = limiter.RegisterFailure(address, name);
            return unknown.IsLocked
                ? this.TooManyAttempts(unknown)
                : Unauthorized(new { message = "No account found with that username or email." });
        }

        var check = passwords.Check(user, request.Password, address, name);
        if (check.Attempts.IsLocked)
        {
            logger.LogWarning("Login is locked for student {UserId} after repeated wrong passwords.", user.Id);
            return this.TooManyAttempts(check.Attempts);
        }
        if (!check.Succeeded)
        {
            return Unauthorized(new { message = "Incorrect password.", attemptsRemaining = check.Attempts.AttemptsRemaining });
        }

        limiter.Reset(name);
        return await SignedInAsync(user, cancellation);
    }

    [HttpPost("/api/auth/logout")]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> LogoutApi() => Ok(new { csrfToken = await signIn.SignOutAsync(HttpContext) });

    /// <summary>Who is signed in here, with a fresh antiforgery token for that student.</summary>
    [HttpGet("/api/auth/me")]
    public async Task<IActionResult> Me([FromServices] IAntiforgery antiforgery, CancellationToken cancellation)
    {
        var user = User.Identity?.IsAuthenticated == true ? await accounts.GetAsync(User.GetUserId(), cancellation) : null;
        return Ok(new
        {
            csrfToken = antiforgery.GetAndStoreTokens(HttpContext).RequestToken,
            user = user is null ? null : AccountDto.From(user),
        });
    }

    private async Task<IActionResult> SignedInAsync(Models.User user, CancellationToken cancellation) => Ok(new
    {
        csrfToken = await signIn.SignInAsync(HttpContext, user),
        user = AccountDto.From(user),
        workspace = await workspaces.LoadAsync(user.Id, cancellation),
    });

    private async Task<IActionResult> AuthPage(string mode, string title, string? returnUrl)
    {
        var props = new PageProps
        {
            InitialPage = "auth",
            AuthMode = mode,
            ReturnUrl = Url.IsLocalUrl(returnUrl) ? returnUrl : null,
        };
        return View("Index", await pages.CreateAsync(User, title, props, HttpContext.RequestAborted));
    }
}
