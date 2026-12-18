using System.Net;
using System.Text.Json.Nodes;
using Gradey.Tests.Support;

namespace Gradey.Tests.Api;

/// <summary>Saving and loading progress through the JSON the browser uses.</summary>
[TestFixture]
public class StateTests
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

    [Test]
    public async Task Progress_comes_back_in_the_same_shape()
    {
        // Arrange
        var sent = AccessTests.State("Operating Systems");

        // Act
        var response = await _student.SendAsync(HttpMethod.Put, "/api/state", sent);
        var loaded = await _student.GetJsonAsync("/api/state");

        // Assert
        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.OK));
        var subject = loaded["subjects"]![0]!;
        Assert.That(subject["formula"]!.GetValue<string>(), Is.EqualTo("minor"));
        Assert.That(subject["attendance"]![0]!.ToJsonString(), Is.EqualTo("""{"date":"2026-12-03","status":"late"}"""));
        Assert.That(subject["parts"]![0]!["categories"]![0]!["scores"]![1]!["score"], Is.Null);
        Assert.That(loaded["todos"]![0]!["intensity"]!.GetValue<string>(), Is.EqualTo("heavy"));
        Assert.That(loaded["heatmap"]!.ToJsonString(), Is.EqualTo("""{"2026-12-18":3}"""));
        Assert.That(loaded["lastActive"]!.GetValue<string>(), Is.EqualTo("2026-12-18T03:15:30.123Z"));
        Assert.That(JsonNode.DeepEquals(loaded["settings"], sent["settings"]), Is.True);
    }

    [Test]
    public async Task Invalid_progress_is_refused_with_a_reason()
    {
        // Arrange
        var state = AccessTests.State("Operating Systems");
        state["subjects"]![0]!["name"] = "";

        // Act
        var response = await _student.SendAsync(HttpMethod.Put, "/api/state", state);

        // Assert
        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.BadRequest));
        Assert.That(await AuthTests.MessageAsync(response), Is.EqualTo("Enter a subject name."));
    }

    [Test]
    public async Task Pages_include_the_signed_in_students_progress()
    {
        // Arrange
        await _student.SendAsync(HttpMethod.Put, "/api/state", AccessTests.State("Operating Systems"));

        // Act
        var html = await (await _student.GetAsync("/Grades")).Content.ReadAsStringAsync();

        // Assert
        Assert.That(html, Does.Contain("Operating Systems"));
    }

    [Test]
    public async Task A_name_with_markup_cannot_add_a_script_to_the_page()
    {
        // Arrange
        await _student.SendAsync(HttpMethod.Put, "/api/state", AccessTests.State("</script><script>alert(1)</script>"));

        // Act
        var html = await (await _student.GetAsync("/Grades")).Content.ReadAsStringAsync();

        // Assert
        Assert.That(html, Does.Not.Contain("<script>alert(1)"));
    }
}
