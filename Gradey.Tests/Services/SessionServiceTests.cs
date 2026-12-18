using Gradey.Data;
using Gradey.Models;
using Gradey.Services;
using Gradey.Tests.Support;

namespace Gradey.Tests.Services;

[TestFixture]
public class SessionServiceTests
{
    private const string Firefox = "Mozilla/5.0 (X11; Linux x86_64; rv:140.0) Gecko/20100101 Firefox/140.0";

    private TestDatabase _database = null!;
    private ApplicationDbContext _db = null!;
    private TestClock _clock = null!;
    private SessionService _sessions = null!;
    private User _student = null!;

    [SetUp]
    public async Task SetUp()
    {
        _database = new TestDatabase();
        _clock = new TestClock();
        _student = await Sample.StudentAsync(_database);
        _db = _database.Open();
        _sessions = new SessionService(_db, _clock);
    }

    [TearDown]
    public void TearDown()
    {
        _db.Dispose();
        _database.Dispose();
    }

    [Test]
    public async Task A_student_without_a_login_has_no_sessions()
    {
        // Act
        var sessions = await _sessions.ListAsync(_student.Id);

        // Assert
        Assert.That(sessions, Is.Empty);
    }

    [Test]
    public async Task Signing_in_records_the_device_and_address()
    {
        // Act
        await _sessions.StartAsync(_student.Id, Firefox, "192.168.1.20");

        // Assert
        var session = (await _sessions.ListAsync(_student.Id)).Single();
        Assert.That((session.Device, session.IpAddress, session.CreatedAt), Is.EqualTo(("Firefox on Linux", "192.168.1.20", _clock.Now)));
    }

    [Test]
    public async Task Using_a_session_updates_when_it_was_last_seen()
    {
        // Arrange
        var session = await _sessions.StartAsync(_student.Id, Firefox, null);
        _clock.Advance(TimeSpan.FromHours(2));

        // Act
        var active = await _sessions.IsActiveAsync(_student.Id, session.Id);

        // Assert
        Assert.That(active, Is.True);
        Assert.That((await _sessions.ListAsync(_student.Id)).Single().LastSeenAt, Is.EqualTo(_clock.Now));
    }

    [Test]
    public async Task Ending_a_session_signs_only_that_device_out()
    {
        // Arrange
        var laptop = await _sessions.StartAsync(_student.Id, Firefox, null);
        var phone = await _sessions.StartAsync(_student.Id, Firefox, null);

        // Act
        await _sessions.EndAsync(_student.Id, phone.Id);

        // Assert
        Assert.That(await _sessions.IsActiveAsync(_student.Id, phone.Id), Is.False);
        Assert.That(await _sessions.IsActiveAsync(_student.Id, laptop.Id), Is.True);
    }

    [Test]
    public async Task Ending_the_others_keeps_the_current_session()
    {
        // Arrange
        var current = await _sessions.StartAsync(_student.Id, Firefox, null);
        await _sessions.StartAsync(_student.Id, Firefox, null);
        await _sessions.StartAsync(_student.Id, Firefox, null);

        // Act
        await _sessions.EndOthersAsync(_student.Id, current.Id);

        // Assert
        Assert.That((await _sessions.ListAsync(_student.Id)).Select(s => s.Id), Is.EqualTo(new[] { current.Id }));
    }

    [Test]
    public async Task A_student_cannot_end_or_use_someone_elses_session()
    {
        // Arrange
        var classmate = await Sample.StudentAsync(_database, "jose");
        var theirs = await _sessions.StartAsync(classmate.Id, Firefox, null);

        // Act
        var ended = await _sessions.EndAsync(_student.Id, theirs.Id);

        // Assert
        Assert.That(ended, Is.False);
        Assert.That(await _sessions.IsActiveAsync(_student.Id, theirs.Id), Is.False);
        Assert.That(await _sessions.IsActiveAsync(classmate.Id, theirs.Id), Is.True);
    }

    [Test]
    public async Task A_session_ends_after_a_week_without_use()
    {
        // Arrange
        var session = await _sessions.StartAsync(_student.Id, Firefox, null);

        // Act
        _clock.Advance(SessionService.Lifetime + TimeSpan.FromMinutes(1));

        // Assert
        Assert.That(await _sessions.IsActiveAsync(_student.Id, session.Id), Is.False);
        Assert.That(await _sessions.ListAsync(_student.Id), Is.Empty);
    }
}
