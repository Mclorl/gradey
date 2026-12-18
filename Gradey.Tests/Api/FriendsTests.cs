using System.Net;
using System.Text.Json.Nodes;
using Gradey.Tests.Support;

namespace Gradey.Tests.Api;

[TestFixture]
public class FriendsTests
{
    private TestApp _app = null!;
    private Browser _maria = null!;
    private Browser _jose = null!;

    [SetUp]
    public async Task SetUp()
    {
        _app = new TestApp();
        _maria = await _app.SignUpAsync("maria");
        _jose = await _app.SignUpAsync("jose");
    }

    [TearDown]
    public void TearDown() => _app.Dispose();

    [Test]
    public async Task Two_students_on_different_devices_can_become_friends()
    {
        // Arrange
        var joseId = await FindAsync(_maria, "jose");
        var mariaId = await FindAsync(_jose, "maria");

        // Act
        await _maria.SendAsync(HttpMethod.Post, $"/api/friends/{joseId}");
        var invites = await _jose.GetJsonAsync("/api/friends");
        await _jose.SendAsync(HttpMethod.Put, $"/api/friends/{mariaId}");
        var friends = await _maria.GetJsonAsync("/api/friends");

        // Assert
        Assert.That(Names(invites["incoming"]), Is.EqualTo(new[] { "maria" }));
        Assert.That(Names(friends["friends"]), Is.EqualTo(new[] { "jose" }));
    }

    [Test]
    public async Task Pending_invites_are_part_of_the_loaded_progress()
    {
        // Arrange
        await _maria.SendAsync(HttpMethod.Post, $"/api/friends/{await FindAsync(_maria, "jose")}");

        // Act
        var state = await _jose.GetJsonAsync("/api/state");

        // Assert
        Assert.That(state["incoming"]!.AsArray(), Has.Count.EqualTo(1));
    }

    [Test]
    public async Task Accepting_an_invite_that_does_not_exist_is_refused()
    {
        // Act
        var response = await _jose.SendAsync(HttpMethod.Put, $"/api/friends/{await FindAsync(_jose, "maria")}");

        // Assert
        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
    }

    private static async Task<string> FindAsync(Browser browser, string username) =>
        (await browser.GetJsonAsync($"/api/friends/search?q={username}"))[0]!["id"]!.GetValue<string>();

    private static IEnumerable<string> Names(JsonNode? cards) => cards!.AsArray().Select(c => c!["username"]!.GetValue<string>());
}
