using Gradey.Models;
using Gradey.Models.Dtos;
using Gradey.Services;
using Gradey.Tests.Support;

namespace Gradey.Tests.Services;

[TestFixture]
public class CsvExportServiceTests
{
    private TestDatabase _database = null!;
    private TestClock _clock = null!;
    private User _student = null!;

    [SetUp]
    public async Task SetUp()
    {
        _database = new TestDatabase();
        _clock = new TestClock();
        _student = await Sample.StudentAsync(_database);
    }

    [TearDown]
    public void TearDown() => _database.Dispose();

    [Test]
    public async Task Export_lists_the_students_own_subjects_scores_and_tasks()
    {
        // Arrange
        var subject = Sample.Subject();
        subject.Parts[0].Categories[0].Scores.Add(Sample.Score("q1", 40, 50));
        subject.Attendance.Add(new AttendanceDto { Date = new DateOnly(2026, 12, 3), Status = AttendanceStatus.Present });
        var workspace = Sample.Workspace(subject);
        workspace.Todos = [Sample.Task("t1", "Finish the ERD", "s1")];
        workspace.ExpLog = [new ExpEntryDto { Date = _clock.Now, Amount = 4, Reason = "Level 1" }];

        // Act
        var lines = await ExportAsync(workspace);

        // Assert
        Assert.That(lines, Does.Contain("1st Semester · 2026–2027,COMP 019,Applications Development,3,Minor,90.00,90.00,On target"));
        Assert.That(lines, Does.Contain("1st Semester · 2026–2027,Applications Development,Class Standing,Quiz,Quiz 1,40,50"));
        Assert.That(lines, Does.Contain("1st Semester · 2026–2027,Applications Development,2026-12-03,Present"));
        Assert.That(lines, Does.Contain("Finish the ERD,Applications Development,2026-12-20,Medium,No,"));
    }

    [Test]
    public async Task Export_shows_times_in_the_students_time_zone()
    {
        // Arrange: 04:00 UTC is 12:00 in Manila.
        var workspace = Sample.Workspace();
        workspace.ExpLog = [new ExpEntryDto { Date = _clock.Now, Amount = 4, Reason = "Level 1" }];

        // Act
        var lines = await ExportAsync(workspace);

        // Assert
        Assert.That(lines, Does.Contain("2026-12-18 12:00,Level 1,4"));
    }

    [Test]
    public async Task Export_of_a_new_account_has_no_made_up_rows()
    {
        // Act
        var text = string.Join('\n', await ExportAsync(null));

        // Assert
        Assert.That(text, Does.Contain("Username,maria"));
        Assert.That(text, Does.Not.Contain("Cell Biology"));
        Assert.That(text, Does.Contain("Average of the current semester,No grade yet"));
    }

    [TestCase("Logic, Design", "\"Logic, Design\"")]
    [TestCase("The \"hard\" one", "\"The \"\"hard\"\" one\"")]
    [TestCase("=SUM(A1:A9)", "'=SUM(A1:A9)")]
    public async Task Export_escapes_names_so_spreadsheets_read_them_as_text(string name, string expected)
    {
        // Act
        var lines = await ExportAsync(Sample.Workspace(Sample.Subject(name: name)));

        // Assert
        Assert.That(lines, Has.Some.Contains($"COMP 019,{expected},3"));
    }

    private async Task<string[]> ExportAsync(WorkspaceDto? workspace)
    {
        await using var db = _database.Open();
        if (workspace is not null) await new WorkspaceService(db, _clock).SaveAsync(_student.Id, workspace);
        var csv = await new CsvExportService(db, _clock).BuildAsync(_student.Id);
        return csv.Split("\r\n");
    }
}
