using System.Security.Claims;

namespace Gradey.Services;

/// <summary>Reads the login cookie. Only call these for a signed-in student.</summary>
public static class StudentClaims
{
    public const string Session = "session";

    public static int GetUserId(this ClaimsPrincipal student) => int.Parse(student.FindFirstValue(ClaimTypes.NameIdentifier)!);

    public static Guid GetSessionId(this ClaimsPrincipal student) => Guid.Parse(student.FindFirstValue(Session)!);
}
