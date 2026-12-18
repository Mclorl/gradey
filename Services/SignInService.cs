using System.Security.Claims;
using Gradey.Models;
using Microsoft.AspNetCore.Antiforgery;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;

namespace Gradey.Services;

public interface ISignInService
{
    /// <summary>Signs this browser in. Returns the antiforgery token its next requests need.</summary>
    Task<string> SignInAsync(HttpContext http, User user);

    /// <summary>Signs this browser out. Returns the antiforgery token its next requests need.</summary>
    Task<string> SignOutAsync(HttpContext http);
}

public class SignInService(ISessionService sessions, IAntiforgery antiforgery) : ISignInService
{
    private const string Scheme = CookieAuthenticationDefaults.AuthenticationScheme;

    public async Task<string> SignInAsync(HttpContext http, User user)
    {
        await EndCurrentAsync(http);
        var session = await sessions.StartAsync(
            user.Id, http.Request.Headers.UserAgent, DeviceName.Address(http.Connection.RemoteIpAddress), http.RequestAborted);

        var student = new ClaimsPrincipal(new ClaimsIdentity(
            [new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()), new Claim(StudentClaims.Session, session.Id.ToString())], Scheme));
        await http.SignInAsync(Scheme, student, new AuthenticationProperties { IsPersistent = true });
        return NewToken(http, student);
    }

    public async Task<string> SignOutAsync(HttpContext http)
    {
        await EndCurrentAsync(http);
        await http.SignOutAsync(Scheme);
        return NewToken(http, new ClaimsPrincipal(new ClaimsIdentity()));
    }

    private async Task EndCurrentAsync(HttpContext http)
    {
        if (http.User.Identity?.IsAuthenticated == true)
        {
            await sessions.EndAsync(http.User.GetUserId(), http.User.GetSessionId(), http.RequestAborted);
        }
    }

    /// <summary>A token only works for the student it was made for, so signing in or out needs a new one.</summary>
    private string NewToken(HttpContext http, ClaimsPrincipal visitor)
    {
        http.User = visitor;
        return antiforgery.GetAndStoreTokens(http).RequestToken!;
    }
}
