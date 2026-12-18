using System.Net;
using System.Text.Json.Nodes;
using Gradey.Tests.Support;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Controllers;
using Microsoft.AspNetCore.Mvc.Infrastructure;
using Microsoft.AspNetCore.Routing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace Gradey.Tests.Api;

/// <summary>Who may see and change what.</summary>
[TestFixture]
public class AccessTests
{
    private TestApp _app = null!;

    [SetUp]
    public void SetUp() => _app = new TestApp();

    [TearDown]
    public void TearDown() => _app.Dispose();

    [TestCase("GET", "/api/state")]
    [TestCase("PUT", "/api/state")]
    [TestCase("GET", "/api/friends")]
    [TestCase("GET", "/api/friends/search?q=maria")]
    [TestCase("GET", "/api/friends/leaderboard?everyone=true")]
    [TestCase("POST", "/api/friends/1")]
    [TestCase("GET", "/api/settings/sessions")]
    [TestCase("GET", "/api/settings/export/csv")]
    [TestCase("PUT", "/api/settings/account")]
    [TestCase("DELETE", "/api/settings/account")]
    public async Task Visitors_get_no_student_data(string method, string url)
    {
        // Arrange
        await _app.SignUpAsync("maria");
        var visitor = await _app.OpenBrowserAsync();

        // Act
        var response = await visitor.SendAsync(new HttpMethod(method), url);

        // Assert
        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.Unauthorized));
        Assert.That(await response.Content.ReadAsStringAsync(), Does.Not.Contain("maria"));
    }

    [Test]
    public async Task The_old_student_directory_is_gone()
    {
        // Arrange
        var student = await _app.SignUpAsync("maria");

        // Act
        var response = await student.GetAsync("/api/directory");

        // Assert
        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.NotFound));
    }

    [TestCase("/Home")]
    [TestCase("/Dashboard")]
    [TestCase("/Grades")]
    [TestCase("/Profile")]
    [TestCase("/Friends")]
    [TestCase("/Settings")]
    public async Task App_pages_send_visitors_to_the_login_page(string url)
    {
        // Arrange
        var visitor = await _app.OpenBrowserAsync();

        // Act
        var response = await visitor.GetAsync(url);

        // Assert
        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.Redirect));
        Assert.That(response.Headers.Location!.PathAndQuery, Does.StartWith("/Auth/Login?ReturnUrl="));
    }

    [Test]
    public void Only_the_entry_pages_and_sign_in_endpoints_are_public()
    {
        // Act
        var open = _app.Services.GetRequiredService<EndpointDataSource>().Endpoints
            .OfType<RouteEndpoint>()
            .Where(e => e.Metadata.GetMetadata<ControllerActionDescriptor>() is not null)
            .Where(e => e.Metadata.GetMetadata<IAllowAnonymous>() is not null)
            .Select(e => e.Metadata.GetMetadata<ControllerActionDescriptor>()!)
            .Select(a => $"{a.ControllerName}.{a.ActionName}")
            .Distinct()
            .Order();

        // Assert
        Assert.That(open, Is.EqualTo(new[]
        {
            "Auth.Login", "Auth.LoginApi", "Auth.LogoutApi", "Auth.Me", "Auth.Register", "Auth.RegisterApi",
            "Home.Error", "Home.Index", "Loading.Index", "Loading.Var1", "Loading.Var2",
        }));
    }

    [Test]
    public void Every_action_that_changes_data_checks_the_antiforgery_token()
    {
        // Act
        var unchecked_ = _app.Services.GetRequiredService<IActionDescriptorCollectionProvider>().ActionDescriptors.Items
            .OfType<ControllerActionDescriptor>()
            .Where(a => a.EndpointMetadata.OfType<HttpMethodMetadata>().Any(m => m.HttpMethods.Any(method => method != "GET")))
            .Where(a => a.MethodInfo.GetCustomAttributes(typeof(ValidateAntiForgeryTokenAttribute), true).Length == 0)
            .Select(a => a.DisplayName);

        // Assert
        Assert.That(unchecked_, Is.Empty);
    }

    [Test]
    public async Task A_change_without_the_antiforgery_token_is_refused()
    {
        // Arrange
        var student = await _app.SignUpAsync("maria");

        // Act
        var response = await student.SendAsync(HttpMethod.Put, "/api/state", Sample.Workspace(Sample.Subject()), withToken: false);

        // Assert
        await using var db = _app.OpenDatabase();
        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.BadRequest));
        Assert.That(await db.Subjects.CountAsync(), Is.Zero);
    }

    [Test]
    public async Task Students_only_read_their_own_progress()
    {
        // Arrange
        var maria = await _app.SignUpAsync("maria");
        await maria.SendAsync(HttpMethod.Put, "/api/state", State("My private subject"));
        var jose = await _app.SignUpAsync("jose");

        // Act
        var state = await jose.GetJsonAsync("/api/state");

        // Assert
        Assert.That(state["subjects"]!.AsArray(), Is.Empty);
    }

    [Test]
    public async Task Classmates_see_a_card_without_private_details()
    {
        // Arrange
        var maria = await _app.SignUpAsync("maria");
        await maria.SendAsync(HttpMethod.Put, "/api/state", State("My private subject"));
        var jose = await _app.SignUpAsync("jose");

        // Act
        var cards = (await jose.GetJsonAsync("/api/friends/search?q=maria")).AsArray();

        // Assert
        Assert.That(cards.Single()!.AsObject().Select(p => p.Key), Is.EquivalentTo(new[]
        {
            "id", "username", "displayName", "classId", "avatar", "level", "exp", "weeklyExp", "streak", "lastActiveAt",
        }));
        Assert.That(cards.ToJsonString(), Does.Not.Contain("@example.com").And.Not.Contain("private"));
    }

    /// <summary>Progress in the JSON the browser sends.</summary>
    internal static JsonNode State(string subject) => JsonNode.Parse($$"""
        {
          "profile": { "displayName": "Maria", "classId": "mage", "bio": "", "coverTheme": "frost", "avatar": { "hair": 1, "clothes": 2, "body": 3 }, "showcase": [] },
          "exp": 12,
          "expLog": [{ "date": "2026-12-18T03:15:30.123Z", "amount": 4, "reason": "Level 1" }],
          "subjects": [{
            "id": "s1", "name": "{{subject}}", "code": "COMP 019", "units": 3, "formula": "minor", "createdAt": "2026-12-01T00:00:00.000Z",
            "parts": [{ "id": "p1", "name": "Class Standing", "weight": 100, "categories": [
              { "id": "c1", "name": "Quiz", "weight": 100, "scores": [{ "id": "q1", "label": "Quiz 1", "score": 40, "total": 50 }, { "id": "q2", "label": "Quiz 2", "score": null, "total": 50 }] }] }],
            "attendance": [{ "date": "2026-12-03", "status": "late" }]
          }],
          "semesters": [],
          "todos": [{ "id": "t1", "title": "Finish the ERD", "subjectId": "s1", "deadline": "2026-12-20", "intensity": "heavy", "done": false }],
          "tracks": [], "activeTrackId": null,
          "activity": [{ "id": "a1", "date": "2026-12-18T03:15:30.123Z", "text": "Added subject", "kind": "subject" }],
          "heatmap": { "2026-12-18": 3 },
          "friends": [], "incoming": [], "outgoing": [],
          "questsDone": { "date": "2026-12-18", "ids": [] },
          "claimedAchievements": [], "seenAchievementUnlocks": [], "seenCosmetics": [],
          "settings": { "semesterLabel": "1st Semester", "schoolYear": "2026–2027", "language": "Tagalog", "defaultGrading": { "formula": "minor", "parts": [] } },
          "lastActive": "2026-12-18T03:15:30.123Z"
        }
        """)!;
}
