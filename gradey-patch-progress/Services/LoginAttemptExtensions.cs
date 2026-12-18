using Microsoft.AspNetCore.Mvc;

namespace Gradey.Services;

public static class LoginAttemptExtensions
{
    /// <summary>Builds the standard HTTP 429 response (with a Retry-After header) for a locked account/IP.</summary>
    public static IActionResult TooManyAttempts(this ControllerBase controller, AttemptStatus status)
    {
        var seconds = Math.Max(1, (int)Math.Ceiling(status.RetryAfter.TotalSeconds));
        var minutes = Math.Max(1, (int)Math.Ceiling(status.RetryAfter.TotalMinutes));
        controller.Response.Headers["Retry-After"] = seconds.ToString();

        return controller.StatusCode(StatusCodes.Status429TooManyRequests, new
        {
            success = false,
            locked = true,
            retryAfterSeconds = seconds,
            message = $"Too many failed password attempts. Please try again in {minutes} minute{(minutes == 1 ? "" : "s")}.",
        });
    }
}
