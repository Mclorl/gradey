using Gradey.Data;
using Gradey.Models;
using Gradey.Models.Dtos;
using Gradey.Services;
using Gradey.Tests.Support;

namespace Gradey.Tests.Services;

[TestFixture]
public class FriendServiceTests
{
    private TestDatabase _database = null!;
    private ApplicationDbContext _db = null!;
    private TestClock _clock = null!;
    private FriendService _friends = null!;
    private User _maria = null!;
    private User _jose = null!;

    [SetUp]
    public async Task SetUp()
    {
        _database = new TestDatabase();
        _clock = new TestClock();
        _maria = await Sample.StudentAsync(_database, "maria");
        _jose = await Sample.StudentAsync(_database, "jose");
        _db = _database.Open();
        _friends = new FriendService(_db, _clock);
    }

    [TearDown]
    public void TearDown()
    {
        _db.Dispose();
        _database.Dispose();
    }

    [Test]
    public async Task A_request_reaches_the_other_student()
    {
        // Act
        var status = await _friends.RequestAsync(_maria.Id, _jose.Id);

        // Assert
        var theirs = await _friends.GetCircleAsync(_jose.Id);
        var mine = await _friends.GetCircleAsync(_maria.Id);
        Assert.That(status, Is.EqualTo(FriendshipStatus.Pending));
        Assert.That(theirs.Incoming.Single().Username, Is.EqualTo("maria"));
        Assert.That(mine.Outgoing.Single().Username, Is.EqualTo("jose"));
        Assert.That(mine.Friends, Is.Empty);
    }

    [Test]
    public async Task Accepting_makes_both_students_friends()
    {
        // Arrange
        await _friends.RequestAsync(_maria.Id, _jose.Id);

        // Act
        var accepted = await _friends.AcceptAsync(_jose.Id, _maria.Id);

        // Assert
        Assert.That(accepted, Is.True);
        Assert.That((await _friends.GetCircleAsync(_maria.Id)).Friends.Single().Username, Is.EqualTo("jose"));
        Assert.That((await _friends.GetCircleAsync(_jose.Id)).Friends.Single().Username, Is.EqualTo("maria"));
    }

    [Test]
    public async Task A_student_cannot_accept_their_own_request()
    {
        // Arrange
        await _friends.RequestAsync(_maria.Id, _jose.Id);

        // Act
        var accepted = await _friends.AcceptAsync(_maria.Id, _jose.Id);

        // Assert
        Assert.That(accepted, Is.False);
        Assert.That((await _friends.GetCircleAsync(_maria.Id)).Friends, Is.Empty);
    }

    [Test]
    public async Task Requesting_someone_who_already_asked_accepts_their_request()
    {
        // Arrange
        await _friends.RequestAsync(_maria.Id, _jose.Id);

        // Act
        var status = await _friends.RequestAsync(_jose.Id, _maria.Id);

        // Assert
        Assert.That(status, Is.EqualTo(FriendshipStatus.Accepted));
        Assert.That(_db.Friendships.Count(), Is.EqualTo(1));
    }

    [Test]
    public async Task Sending_a_request_twice_keeps_one()
    {
        // Arrange
        await _friends.RequestAsync(_maria.Id, _jose.Id);

        // Act
        var status = await _friends.RequestAsync(_maria.Id, _jose.Id);

        // Assert
        Assert.That(status, Is.EqualTo(FriendshipStatus.Pending));
        Assert.That(_db.Friendships.Count(), Is.EqualTo(1));
    }

    [Test]
    public async Task Requests_to_yourself_or_to_nobody_are_refused()
    {
        // Act
        var self = await _friends.RequestAsync(_maria.Id, _maria.Id);
        var nobody = await _friends.RequestAsync(_maria.Id, 9999);

        // Assert
        Assert.That((self, nobody), Is.EqualTo(((FriendshipStatus?)null, (FriendshipStatus?)null)));
    }

    [Test]
    public async Task Removing_a_friend_removes_it_for_both()
    {
        // Arrange
        await _friends.RequestAsync(_maria.Id, _jose.Id);
        await _friends.AcceptAsync(_jose.Id, _maria.Id);

        // Act
        await _friends.RemoveAsync(_maria.Id, _jose.Id);

        // Assert
        Assert.That((await _friends.GetCircleAsync(_jose.Id)).Friends, Is.Empty);
    }

    [TestCase("jos", 1)]
    [TestCase("@JOSE", 1)]
    [TestCase("maria", 0, Description = "Search leaves out the student who is searching")]
    [TestCase("%", 0, Description = "A wildcard is searched as plain text")]
    [TestCase(" ", 0)]
    public async Task Search_finds_classmates_by_name(string query, int expected)
    {
        // Act
        var results = await _friends.SearchAsync(_maria.Id, query);

        // Assert
        Assert.That(results, Has.Count.EqualTo(expected));
    }

    [Test]
    public async Task Leaderboard_ranks_by_EXP_earned_in_the_last_week()
    {
        // Arrange: Maria has more EXP in total, but Jose earned more this week.
        await SaveExpAsync(_maria.Id, total: 90, (daysAgo: 20, amount: 80), (daysAgo: 1, amount: 10));
        await SaveExpAsync(_jose.Id, total: 25, (daysAgo: 2, amount: 25));

        // Act
        var board = await _friends.LeaderboardAsync(_maria.Id, everyone: true);

        // Assert
        Assert.That(board.Select(s => (s.Username, s.WeeklyExp)), Is.EqualTo(new[] { ("jose", 25), ("maria", 10) }));
    }

    [Test]
    public async Task Friends_leaderboard_leaves_out_strangers()
    {
        // Act
        var board = await _friends.LeaderboardAsync(_maria.Id, everyone: false);

        // Assert
        Assert.That(board.Select(s => s.Username), Is.EqualTo(new[] { "maria" }));
    }

    private async Task SaveExpAsync(int userId, int total, params (int daysAgo, int amount)[] entries)
    {
        var workspace = Sample.Workspace();
        workspace.Exp = total;
        workspace.ExpLog = [.. entries.Select(e => new ExpEntryDto { Date = _clock.Now.AddDays(-e.daysAgo), Amount = e.amount, Reason = "Quest" })];
        await using var db = _database.Open();
        await new WorkspaceService(db, _clock).SaveAsync(userId, workspace);
    }
}
