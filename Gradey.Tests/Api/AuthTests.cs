using System.Net;
using System.Net.Http.Json;
using System.Text.Json.Nodes;
using Gradey.Tests.Support;

namespace Gradey.Tests.Api;

[TestFixture]
public class AuthTests
{
    private TestApp _app = null!;

    [SetUp]
    public void SetUp() => _app = new TestApp();

    [TearDown]
    public void TearDown() => _app.Dispose();

    [Test]
    public async Task Signing_up_signs_the_student_in()
    {
        // Act
        var browser = await _app.SignUpAsync("maria");

        // Assert
        var me = await browser.GetJsonAsync("/api/auth/me");
        Assert.That(me["user"]!["username"]!.GetValue<string>(), Is.EqualTo("maria"));
        Assert.That((await browser.GetAsync("/Home")).StatusCode, Is.EqualTo(HttpStatusCode.OK));
    }

    [TestCase("ab", "ab@example.com", "secret123", "Username must be")]
    [TestCase("maria", "not-an-email", "secret123", "Enter a valid email address.")]
    [TestCase("maria", "maria@example.com", "short", "Password must be at least 6 characters.")]
    public async Task Signing_up_with_invalid_details_explains_what_is_wrong(string username, string email, string password, string expected)
    {
        // Arrange
        var browser = await _app.OpenBrowserAsync();

        // Act
        var response = await browser.SendAsync(HttpMethod.Post, "/api/auth/register", new { username, email, password });

        // Assert
        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.BadRequest));
        Assert.That(await MessageAsync(response), Does.StartWith(expected));
    }

    [TestCase("maria")]
    [TestCase("maria@example.com")]
    public async Task Logging_in_returns_the_saved_progress(string login)
    {
        // Arrange
        var laptop = await _app.SignUpAsync("maria");
        await laptop.SendAsync(HttpMethod.Put, "/api/state", AccessTests.State("Operating Systems"));
        var phone = await _app.OpenBrowserAsync(Browser.Phone);

        // Act
        var response = await phone.LoginAsync(login);

        // Assert
        var json = await response.Content.ReadFromJsonAsync<JsonNode>();
        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.OK));
        Assert.That(json!["workspace"]!["subjects"]![0]!["name"]!.GetValue<string>(), Is.EqualTo("Operating Systems"));
    }

    [Test]
    public async Task A_wrong_password_is_refused()
    {
        // Arrange
        await _app.SignUpAsync("maria");
        var browser = await _app.OpenBrowserAsync();

        // Act
        var response = await browser.LoginAsync("maria", "wrong-password");

        // Assert
        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.Unauthorized));
        Assert.That(await MessageAsync(response), Is.EqualTo("Incorrect password."));
        Assert.That((await browser.GetAsync("/api/state")).StatusCode, Is.EqualTo(HttpStatusCode.Unauthorized));
    }

    [Test]
    public async Task Five_wrong_passwords_lock_the_account_even_for_the_right_one()
    {
        // Arrange
        await _app.SignUpAsync("maria");
        var browser = await _app.OpenBrowserAsync();
        for (var i = 0; i < 5; i++) await browser.LoginAsync("maria", "wrong-password");

        // Act
        var locked = await browser.LoginAsync("maria");
        _app.Clock.Advance(TimeSpan.FromMinutes(15));
        var afterWaiting = await browser.LoginAsync("maria");

        // Assert
        Assert.That(locked.StatusCode, Is.EqualTo(HttpStatusCode.TooManyRequests));
        Assert.That(locked.Headers.RetryAfter!.Delta, Is.EqualTo(TimeSpan.FromMinutes(15)));
        Assert.That(afterWaiting.StatusCode, Is.EqualTo(HttpStatusCode.OK));
    }

    [Test]
    public async Task Logging_out_ends_the_session_on_the_server()
    {
        // Arrange
        var browser = await _app.SignUpAsync("maria");

        // Act
        await browser.SendAsync(HttpMethod.Post, "/api/auth/logout");

        // Assert
        await using var db = _app.OpenDatabase();
        Assert.That((await browser.GetAsync("/api/state")).StatusCode, Is.EqualTo(HttpStatusCode.Unauthorized));
        Assert.That(db.UserSessions.Count(), Is.Zero);
    }

    internal static async Task<string> MessageAsync(HttpResponseMessage response) =>
        (await response.Content.ReadFromJsonAsync<JsonNode>())!["message"]!.GetValue<string>();
}
