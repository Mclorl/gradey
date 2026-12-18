using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;

namespace Gradey.Services;

/// <summary>Checks every login cookie against the saved sessions, so a session that was ended stops working at once.</summary>
public class SessionCookieEvents(ISessionService sessions, ILogger<SessionCookieEvents> logger) : CookieAuthenticationEvents
{
    private const string DatabaseDown = "Gradey.DatabaseDown";

    public override async Task ValidatePrincipal(CookieValidatePrincipalContext context)
    {
        var http = context.HttpContext;
        var student = context.Principal!;
        try
        {
            if (student.HasClaim(c => c.Type == StudentClaims.Session)
                && await sessions.IsActiveAsync(student.GetUserId(), student.GetSessionId(), http.RequestAborted))
            {
                return;
            }
        }
        catch (Exception ex) when (DatabaseErrors.IsUnavailable(ex))
        {
            // Nobody gets in without the check, but the cookie stays valid for when the database is back.
            logger.LogError(ex, "Could not check a login session.");
            http.Items[DatabaseDown] = true;
            context.RejectPrincipal();
            return;
        }

        context.RejectPrincipal();
        await http.SignOutAsync(CookieAuthenticationDefaults.AuthenticationScheme);
    }

    public override Task RedirectToLogin(RedirectContext<CookieAuthenticationOptions> context)
    {
        if (!context.Request.Path.StartsWithSegments("/api")) return base.RedirectToLogin(context);

        var databaseDown = context.HttpContext.Items.ContainsKey(DatabaseDown);
        context.Response.StatusCode = databaseDown ? StatusCodes.Status503ServiceUnavailable : StatusCodes.Status401Unauthorized;
        return context.Response.WriteAsJsonAsync(new { message = databaseDown ? DatabaseErrors.Message : "Please log in to continue." });
    }
}
