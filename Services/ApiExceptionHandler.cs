using Microsoft.AspNetCore.Diagnostics;

namespace Gradey.Services;

/// <summary>Answers a failed API call with JSON the page can show. Failed pages go on to the error page.</summary>
public class ApiExceptionHandler : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(HttpContext http, Exception exception, CancellationToken cancellation)
    {
        if (!http.Request.Path.StartsWithSegments("/api")) return false;

        var databaseDown = DatabaseErrors.IsUnavailable(exception);
        http.Response.StatusCode = databaseDown ? StatusCodes.Status503ServiceUnavailable : StatusCodes.Status500InternalServerError;
        var message = databaseDown ? DatabaseErrors.Message : "Something went wrong on our side. Please try again.";
        await http.Response.WriteAsJsonAsync(new { message }, cancellation);
        return true;
    }
}
