using System.Net;
using System.Text;
using Gradey.Tests.Support;
using Microsoft.EntityFrameworkCore;

namespace Gradey.Tests.Api;

[TestFixture]
public class SettingsTests
{
    private TestApp _app = null!;
    private Browser _student = null!;

    [SetUp]
    public async Task SetUp()
    {
        _app = new TestApp();
        _student = await _app.SignUpAsync("maria");
    }

    [TearDown]
    public void TearDown() => _app.Dispose();

    // ---------- Active sessions ----------

    [Test]
    public async Task Sessions_lists_only_devices_that_really_signed_in()
    {
        // Arrange
        var phone = await _app.OpenBrowserAsync(Browser.Phone);
        await phone.LoginAsync("maria");

        // Act
        var sessions = (await _student.GetJsonAsync("/api/settings/sessions")).AsArray();

        // Assert
        Assert.That(
            sessions.Select(s => (s!["device"]!.GetValue<string>(), s["isCurrent"]!.GetValue<bool>())),
            Is.EquivalentTo(new[] { ("Firefox on Linux", true), ("Chrome on Android", false) }));
    }

    [Test]
    public async Task Signing_out_another_device_locks_it_out()
    {
        // Arrange
        var phone = await _app.OpenBrowserAsync(Browser.Phone);
        await phone.LoginAsync("maria");
        var sessions = (await _student.GetJsonAsync("/api/settings/sessions")).AsArray();
        var phoneId = sessions.Single(s => !s!["isCurrent"]!.GetValue<bool>())!["id"]!.GetValue<string>();

        // Act
        await _student.SendAsync(HttpMethod.Delete, $"/api/settings/sessions/{phoneId}");

        // Assert
        Assert.That((await phone.GetAsync("/api/state")).StatusCode, Is.EqualTo(HttpStatusCode.Unauthorized));
        Assert.That((await _student.GetAsync("/api/state")).StatusCode, Is.EqualTo(HttpStatusCode.OK));
    }

    [Test]
    public async Task Signing_out_all_other_devices_keeps_this_one()
    {
        // Arrange
        var phone = await _app.OpenBrowserAsync(Browser.Phone);
        await phone.LoginAsync("maria");

        // Act
        await _student.SendAsync(HttpMethod.Delete, "/api/settings/sessions");

        // Assert
        Assert.That((await phone.GetAsync("/api/state")).StatusCode, Is.EqualTo(HttpStatusCode.Unauthorized));
        Assert.That((await _student.GetJsonAsync("/api/settings/sessions")).AsArray(), Has.Count.EqualTo(1));
    }

    // ---------- Account ----------

    [Test]
    public async Task Saving_account_details_changes_how_the_student_logs_in()
    {
        // Act
        var response = await _student.SendAsync(HttpMethod.Put, "/api/settings/account", new { username = "maria_liz", email = "liz@example.com" });

        // Assert
        var browser = await _app.OpenBrowserAsync();
        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.OK));
        Assert.That((await browser.LoginAsync("liz@example.com")).StatusCode, Is.EqualTo(HttpStatusCode.OK));
    }

    [Test]
    public async Task Changing_the_password_replaces_it_and_signs_out_other_devices()
    {
        // Arrange
        var phone = await _app.OpenBrowserAsync(Browser.Phone);
        await phone.LoginAsync("maria");

        // Act
        var response = await _student.SendAsync(HttpMethod.Post, "/api/settings/password",
            new { currentPassword = Browser.Password, newPassword = "new-secret", confirmPassword = "new-secret" });

        // Assert
        var browser = await _app.OpenBrowserAsync();
        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.OK));
        Assert.That((await phone.GetAsync("/api/state")).StatusCode, Is.EqualTo(HttpStatusCode.Unauthorized));
        Assert.That((await browser.LoginAsync("maria")).StatusCode, Is.EqualTo(HttpStatusCode.Unauthorized));
        Assert.That((await browser.LoginAsync("maria", "new-secret")).StatusCode, Is.EqualTo(HttpStatusCode.OK));
    }

    [TestCase("wrong-password", "new-secret", "new-secret", "Incorrect password.")]
    [TestCase(Browser.Password, "new-secret", "different", "New password and confirmation do not match.")]
    [TestCase(Browser.Password, "short", "short", "New password must be at least 6 characters.")]
    [TestCase(Browser.Password, Browser.Password, Browser.Password, "New password must be different from your current password.")]
    public async Task A_password_change_with_a_mistake_is_refused(string current, string next, string confirm, string expected)
    {
        // Act
        var response = await _student.SendAsync(HttpMethod.Post, "/api/settings/password",
            new { currentPassword = current, newPassword = next, confirmPassword = confirm });

        // Assert
        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.BadRequest));
        Assert.That(await AuthTests.MessageAsync(response), Is.EqualTo(expected));
    }

    [Test]
    public async Task Deleting_the_account_needs_the_password()
    {
        // Act
        var refused = await _student.SendAsync(HttpMethod.Delete, "/api/settings/account", new { password = "wrong-password" });
        var remaining = await CountStudentsAsync();
        var accepted = await _student.SendAsync(HttpMethod.Delete, "/api/settings/account", new { password = Browser.Password });

        // Assert
        Assert.That((refused.StatusCode, remaining), Is.EqualTo((HttpStatusCode.BadRequest, 1)));
        Assert.That(accepted.StatusCode, Is.EqualTo(HttpStatusCode.OK));
        Assert.That(await CountStudentsAsync(), Is.Zero);
    }

    // ---------- Export ----------

    [Test]
    public async Task Export_downloads_the_students_own_records()
    {
        // Arrange
        await _student.SendAsync(HttpMethod.Put, "/api/state", AccessTests.State("Operating Systems"));

        // Act
        var response = await _student.GetAsync("/api/settings/export/csv");

        // Assert
        var bytes = await response.Content.ReadAsByteArrayAsync();
        Assert.That(response.Content.Headers.ContentType!.MediaType, Is.EqualTo("text/csv"));
        Assert.That(response.Content.Headers.ContentDisposition!.FileName, Is.EqualTo("gradey-maria-2026-12-18.csv"));
        Assert.That(bytes.Take(3), Is.EqualTo(Encoding.UTF8.Preamble.ToArray()), "Excel needs the byte order mark to read accents");
        Assert.That(Encoding.UTF8.GetString(bytes), Does.Contain("Operating Systems,3,Minor,90.00"));
    }

    private async Task<int> CountStudentsAsync()
    {
        await using var db = _app.OpenDatabase();
        return await db.Users.CountAsync();
    }
}
