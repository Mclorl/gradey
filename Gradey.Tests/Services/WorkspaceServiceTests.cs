using Gradey.Data;
using Gradey.Models;
using Gradey.Models.Dtos;
using Gradey.Services;
using Gradey.Tests.Support;
using Microsoft.EntityFrameworkCore;

namespace Gradey.Tests.Services;

[TestFixture]
public class WorkspaceServiceTests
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

    // ---------- Create ----------

    [Test]
    public async Task Saving_a_new_subject_creates_its_rows()
    {
        // Arrange
        var subject = Sample.Subject();
        subject.Parts[0].Categories[0].Scores.Add(Sample.Score("q1", 40, 50));
        subject.Attendance.Add(new AttendanceDto { Date = new DateOnly(2026, 12, 3), Status = AttendanceStatus.Late });

        // Act
        await SaveAsync(Sample.Workspace(subject));

        // Assert
        await using var db = _database.Open();
        var saved = await db.Subjects.Include(s => s.Semester).Include(s => s.Attendance).SingleAsync();
        Assert.That((saved.Name, saved.Code, saved.Units), Is.EqualTo(("Applications Development", "COMP 019", 3m)));
        Assert.That((saved.Semester!.Label, saved.Semester.IsCurrent), Is.EqualTo(("1st Semester · 2026–2027", true)));
        Assert.That(saved.Attendance.Single().Status, Is.EqualTo(AttendanceStatus.Late));
        Assert.That(await db.GradeParts.CountAsync(), Is.EqualTo(2));
        Assert.That((await db.ScoreEntries.SingleAsync()).Score, Is.EqualTo(40));
    }

    [Test]
    public async Task Saving_a_task_links_it_to_its_subject()
    {
        // Arrange
        var workspace = Sample.Workspace(Sample.Subject("s1"));
        workspace.Todos = [Sample.Task("t1", "Finish the ERD", "s1"), Sample.Task("t2", "Buy a notebook")];

        // Act
        await SaveAsync(workspace);

        // Assert
        await using var db = _database.Open();
        var tasks = await db.TodoTasks.Include(t => t.Subject).OrderBy(t => t.Position).ToListAsync();
        Assert.That(tasks.Select(t => t.Title), Is.EqualTo(new[] { "Finish the ERD", "Buy a notebook" }));
        Assert.That(tasks[0].Subject!.Code, Is.EqualTo("COMP 019"));
        Assert.That(tasks[1].SubjectId, Is.Null);
    }

    // ---------- Read ----------

    [Test]
    public async Task Loading_returns_what_was_saved()
    {
        // Arrange
        var subject = Sample.Subject();
        subject.Goal = 92.5m;
        subject.Parts[0].Categories[0].Scores = [Sample.Score("q1", 40, 50), Sample.Score("q2", null, 20, "Quiz 2")];
        var workspace = Sample.Workspace(subject);
        workspace.Exp = 34;
        workspace.Profile.Bio = "BSIT student";
        workspace.Profile.Avatar = new AvatarDto { Hair = 1, Clothes = 2, Body = 3 };
        workspace.Profile.Showcase = ["scholar"];
        workspace.ClaimedAchievements = ["first-step"];
        workspace.SeenAchievementUnlocks = ["first-step", "castle"];
        workspace.SeenCosmetics = ["hair:4"];
        workspace.Todos = [Sample.Task("t1", "Finish the ERD", "s1")];
        workspace.Tracks = [Sample.Track("j1", "s1")];
        workspace.ActiveTrackId = "j1";
        workspace.Heatmap = new() { [new DateOnly(2026, 12, 17)] = 2, [new DateOnly(2026, 12, 18)] = 5 };
        workspace.QuestsDone.Ids = ["focus-general"];
        workspace.Activity = [new ActivityDto { Id = "a1", Date = _clock.Now, Text = "Added subject", Kind = ActivityKind.Subject }];
        workspace.ExpLog = [new ExpEntryDto { Date = _clock.Now, Amount = 4, Reason = "Level 1" }];

        // Act
        await SaveAsync(workspace);
        var loaded = await LoadAsync();

        // Assert
        Assert.That(loaded.Profile.DisplayName, Is.EqualTo("Maria"));
        Assert.That(loaded.Profile.ClassId, Is.EqualTo("mage"));
        Assert.That(loaded.Profile.Bio, Is.EqualTo("BSIT student"));
        Assert.That((loaded.Profile.Avatar.Hair, loaded.Profile.Avatar.Clothes, loaded.Profile.Avatar.Body), Is.EqualTo((1, 2, 3)));
        Assert.That(loaded.Profile.Showcase, Is.EqualTo(new[] { "scholar" }));
        Assert.That(loaded.ClaimedAchievements, Is.EqualTo(new[] { "first-step" }));
        Assert.That(loaded.SeenAchievementUnlocks, Is.EquivalentTo(new[] { "first-step", "castle" }));
        Assert.That(loaded.SeenCosmetics, Is.EqualTo(new[] { "hair:4" }));
        Assert.That(loaded.Exp, Is.EqualTo(34));
        Assert.That(loaded.Subjects.Single().Goal, Is.EqualTo(92.5m));
        Assert.That(loaded.Subjects.Single().Parts[0].Categories[0].Scores.Select(s => s.Score), Is.EqualTo(new decimal?[] { 40, null }));
        Assert.That(loaded.Todos.Single().SubjectId, Is.EqualTo("s1"));
        Assert.That(loaded.Tracks.Single().Levels.Select(l => l.Id), Is.EqualTo(new[] { "l1", "l2" }));
        Assert.That(loaded.ActiveTrackId, Is.EqualTo("j1"));
        Assert.That(loaded.Heatmap[new DateOnly(2026, 12, 18)], Is.EqualTo(5));
        Assert.That(loaded.QuestsDone.Ids, Is.EqualTo(new[] { "focus-general" }));
        Assert.That(loaded.Activity.Single().Text, Is.EqualTo("Added subject"));
        Assert.That(loaded.ExpLog.Single().Amount, Is.EqualTo(4));
        Assert.That(loaded.Settings.GetProperty("timeZone").GetString(), Is.EqualTo("Asia/Manila"));
        Assert.That(loaded.LastActive, Is.EqualTo(workspace.LastActive));
        Assert.That(loaded.LastActive.Kind, Is.EqualTo(DateTimeKind.Utc));
    }

    [Test]
    public async Task Loading_a_new_account_gives_an_empty_workspace()
    {
        // Act
        var loaded = await LoadAsync();

        // Assert
        Assert.That(loaded.Profile.ClassId, Is.Null);
        Assert.That(loaded.Subjects, Is.Empty);
        Assert.That(loaded.Todos, Is.Empty);
    }

    // ---------- Update ----------

    [Test]
    public async Task Editing_a_subject_updates_the_same_row()
    {
        // Arrange
        await SaveAsync(Sample.Workspace(Sample.Subject()));
        var originalId = await SubjectRowIdAsync();
        var edited = Sample.Subject(name: "Applications Development and Emerging Technologies");
        edited.Units = 2;

        // Act
        await SaveAsync(Sample.Workspace(edited));

        // Assert
        await using var db = _database.Open();
        var saved = await db.Subjects.SingleAsync();
        Assert.That((saved.Id, saved.Name, saved.Units), Is.EqualTo((originalId, "Applications Development and Emerging Technologies", 2m)));
    }

    [Test]
    public async Task Recording_scores_updates_the_saved_average()
    {
        // Arrange
        await SaveAsync(Sample.Workspace(Sample.Subject()));
        var graded = Sample.Subject();
        graded.Parts[0].Categories[0].Scores.Add(Sample.Score("q1", 40, 50));
        graded.Parts[1].Categories[0].Scores.Add(Sample.Score("e1", 30, 50, "Midterm"));

        // Act
        await SaveAsync(Sample.Workspace(graded));

        // Assert
        await using var db = _database.Open();
        Assert.That((await db.Users.SingleAsync()).OverallGrade, Is.EqualTo(87));
    }

    [Test]
    public async Task Starting_a_new_semester_archives_the_subjects_with_their_scores()
    {
        // Arrange
        var subject = Sample.Subject();
        subject.Parts[0].Categories[0].Scores.Add(Sample.Score("q1", 40, 50));
        await SaveAsync(Sample.Workspace(subject));
        var originalId = await SubjectRowIdAsync();

        var next = Sample.Workspace(Sample.Subject("s2", "Operating Systems", "COMP 020"));
        next.Settings = Sample.Json("""{"semesterLabel":"2nd Semester","schoolYear":"2026–2027"}""");
        next.Semesters = [new SemesterDto { Id = "sem1", Label = "1st Semester · 2026–2027", Subjects = [subject] }];

        // Act
        await SaveAsync(next);

        // Assert
        await using var db = _database.Open();
        var archived = await db.Subjects.Include(s => s.Semester).SingleAsync(s => s.PublicId == "s1");
        Assert.That((archived.Id, archived.Semester!.Label, archived.Semester.IsCurrent), Is.EqualTo((originalId, "1st Semester · 2026–2027", false)));
        Assert.That(await db.ScoreEntries.CountAsync(), Is.EqualTo(1));
        Assert.That((await LoadAsync()).Subjects.Single().Code, Is.EqualTo("COMP 020"));
    }

    [Test]
    public async Task Moving_the_last_archived_subject_back_drops_the_empty_semester()
    {
        // Arrange
        var archived = Sample.Workspace();
        archived.Semesters = [new SemesterDto { Id = "sem1", Label = "Old · 2025–2026", Subjects = [Sample.Subject()] }];
        await SaveAsync(archived);

        // Act
        await SaveAsync(Sample.Workspace(Sample.Subject()));

        // Assert
        await using var db = _database.Open();
        Assert.That((await db.Semesters.SingleAsync()).IsCurrent, Is.True);
        Assert.That(await db.Subjects.CountAsync(), Is.EqualTo(1));
    }

    // ---------- Delete ----------

    [Test]
    public async Task Deleting_a_subject_removes_its_grades_and_keeps_its_tasks_as_personal()
    {
        // Arrange
        var subject = Sample.Subject();
        subject.Parts[0].Categories[0].Scores.Add(Sample.Score("q1", 40, 50));
        var workspace = Sample.Workspace(subject);
        workspace.Todos = [Sample.Task("t1", "Finish the ERD", "s1")];
        workspace.Tracks = [Sample.Track("j1", "s1")];
        await SaveAsync(workspace);

        var without = Sample.Workspace();
        without.Todos = [Sample.Task("t1", "Finish the ERD")];

        // Act
        await SaveAsync(without);

        // Assert
        await using var db = _database.Open();
        Assert.That(await db.Subjects.CountAsync(), Is.Zero);
        Assert.That(await db.ScoreEntries.CountAsync(), Is.Zero);
        Assert.That(await db.JourneyLevels.CountAsync(), Is.Zero);
        Assert.That((await db.TodoTasks.SingleAsync()).SubjectId, Is.Null);
    }

    [Test]
    public async Task Removing_one_score_leaves_the_others()
    {
        // Arrange
        var subject = Sample.Subject();
        subject.Parts[0].Categories[0].Scores = [Sample.Score("q1", 10, 20), Sample.Score("q2", 15, 20, "Quiz 2")];
        await SaveAsync(Sample.Workspace(subject));
        subject.Parts[0].Categories[0].Scores.RemoveAt(0);

        // Act
        await SaveAsync(Sample.Workspace(subject));

        // Assert
        await using var db = _database.Open();
        Assert.That((await db.ScoreEntries.SingleAsync()).Label, Is.EqualTo("Quiz 2"));
    }

    // ---------- Edge cases ----------

    [Test]
    public async Task A_dismissed_achievement_notice_does_not_claim_or_pin_it()
    {
        // Arrange
        var workspace = Sample.Workspace();
        workspace.SeenAchievementUnlocks = ["castle"];

        // Act
        await SaveAsync(workspace);

        // Assert
        var loaded = await LoadAsync();
        Assert.That(loaded.SeenAchievementUnlocks, Is.EqualTo(new[] { "castle" }));
        Assert.That(loaded.ClaimedAchievements, Is.Empty);
        Assert.That(loaded.Profile.Showcase, Is.Empty);
    }

    [Test]
    public async Task Attached_files_keep_the_name_the_student_gave_them()
    {
        // Arrange
        var track = Sample.Track("j1", "s1");
        track.Materials = [new StudyFile { Id = "f1", Name = "ch01_v2.pdf", Label = "Chapter 1", Size = 1024, Type = "application/pdf", Stored = true, AddedAt = _clock.Now }];
        var workspace = Sample.Workspace(Sample.Subject());
        workspace.Tracks = [track];

        // Act
        await SaveAsync(workspace);

        // Assert
        Assert.That((await LoadAsync()).Tracks.Single().Materials, Is.EqualTo(track.Materials));
    }

    [Test]
    public async Task History_is_kept_after_the_browser_drops_old_entries()
    {
        // Arrange
        var first = Sample.Workspace();
        first.ExpLog = [new ExpEntryDto { Date = _clock.Now.AddDays(-40), Amount = 4, Reason = "Level 1" }];
        await SaveAsync(first);
        var second = Sample.Workspace();
        second.ExpLog = [new ExpEntryDto { Date = _clock.Now, Amount = 7, Reason = "Final stage" }];

        // Act
        await SaveAsync(second);
        await SaveAsync(second);

        // Assert
        await using var db = _database.Open();
        Assert.That(await db.ExpEntries.OrderBy(e => e.EarnedAt).Select(e => e.Amount).ToListAsync(), Is.EqualTo(new[] { 4, 7 }));
    }

    [Test]
    public async Task A_task_for_an_unknown_subject_is_saved_as_personal()
    {
        // Arrange
        var workspace = Sample.Workspace();
        workspace.Todos = [Sample.Task("t1", "Finish the ERD", "no-such-subject")];

        // Act
        await SaveAsync(workspace);

        // Assert
        Assert.That((await LoadAsync()).Todos.Single().SubjectId, Is.Null);
    }

    [Test]
    public async Task Students_with_the_same_item_ids_do_not_affect_each_other()
    {
        // Arrange
        var classmate = await Sample.StudentAsync(_database, "jose");
        await SaveAsync(Sample.Workspace(Sample.Subject("s1", "Mine")));
        await SaveAsync(Sample.Workspace(Sample.Subject("s1", "Theirs")), classmate.Id);

        // Act
        await SaveAsync(Sample.Workspace());

        // Assert
        Assert.That((await LoadAsync()).Subjects, Is.Empty);
        Assert.That((await LoadAsync(classmate.Id)).Subjects.Single().Name, Is.EqualTo("Theirs"));
    }

    [Test]
    public async Task Two_saves_at_once_are_both_applied_without_duplicates()
    {
        // Arrange: both contexts read the student before either one writes.
        await using var slow = _database.Open();
        await slow.Users.SingleAsync(u => u.Id == _student.Id);
        await SaveAsync(Sample.Workspace(Sample.Subject("s1", "First version")));

        // Act
        await new WorkspaceService(slow, _clock).SaveAsync(_student.Id, Sample.Workspace(Sample.Subject("s1", "Second version")));

        // Assert
        Assert.That((await LoadAsync()).Subjects.Single().Name, Is.EqualTo("Second version"));
    }

    private async Task SaveAsync(WorkspaceDto workspace, int? userId = null)
    {
        await using var db = _database.Open();
        await new WorkspaceService(db, _clock).SaveAsync(userId ?? _student.Id, workspace);
    }

    private async Task<WorkspaceDto> LoadAsync(int? userId = null)
    {
        await using var db = _database.Open();
        return (await new WorkspaceService(db, _clock).LoadAsync(userId ?? _student.Id))!;
    }

    private async Task<int> SubjectRowIdAsync()
    {
        await using var db = _database.Open();
        return (await db.Subjects.SingleAsync()).Id;
    }
}
