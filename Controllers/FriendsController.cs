using Gradey.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Gradey.Controllers;

/// <summary>Friend requests, classmate search and the leaderboard.</summary>
[Authorize]
[Route("api/friends")]
public class FriendsController(IFriendService friends) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> Circle(CancellationToken cancellation) =>
        Ok(await friends.GetCircleAsync(User.GetUserId(), cancellation));

    [HttpGet("search")]
    public async Task<IActionResult> Search(string? q, CancellationToken cancellation) =>
        Ok(await friends.SearchAsync(User.GetUserId(), q ?? string.Empty, cancellation));

    [HttpGet("leaderboard")]
    public async Task<IActionResult> Leaderboard(bool everyone, CancellationToken cancellation) =>
        Ok(await friends.LeaderboardAsync(User.GetUserId(), everyone, cancellation));

    [HttpPost("{studentId:int}")]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> SendRequest(int studentId, CancellationToken cancellation) =>
        await friends.RequestAsync(User.GetUserId(), studentId, cancellation) is { } status
            ? Ok(new { status })
            : NotFound(new { message = "That student could not be found." });

    [HttpPut("{studentId:int}")]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Accept(int studentId, CancellationToken cancellation) =>
        await friends.AcceptAsync(User.GetUserId(), studentId, cancellation)
            ? Ok(new { accepted = true })
            : NotFound(new { message = "That friend request is no longer there." });

    /// <summary>Unfriends a student, declines their request, or takes back one's own.</summary>
    [HttpDelete("{studentId:int}")]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Remove(int studentId, CancellationToken cancellation)
    {
        await friends.RemoveAsync(User.GetUserId(), studentId, cancellation);
        return Ok(new { removed = true });
    }
}
