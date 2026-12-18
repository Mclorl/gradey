using Gradey.Models;
using Gradey.Models.Dtos;
using Gradey.Services;
using Gradey.Tests.Support;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace Gradey.Tests.Services;

[TestFixture]
public class AccountServiceTests
{
    private TestDatabase _database = null!;

    [SetUp]
    public void SetUp() => _database = new TestDatabase();

    [TearDown]
    public void TearDown() => _database.Dispose();

    [Test]
    public async Task Register_saves_the_account_with_a_hashed_password()
    {
        // Act
        var result = await RegisterAsync("maria", " Maria@Example.com ");

        // Assert
        await using var db = _database.Open();
        var saved = await db.Users.SingleAsync();
        Assert.That(result.Error, Is.Null);
        Assert.That((saved.Username, saved.Email, saved.Xp, saved.OverallGrade), Is.EqualTo(("maria", "maria@example.com", 0, (decimal?)null)));
        Assert.That(saved.PasswordHash, Does.Not.Contain("secret123"));
    }

    [TestCase("MARIA", "other@example.com", "That username is already taken.")]
    [TestCase("jose", "MARIA@example.com", "An account with this email already exists.")]
    public async Task Register_refuses_a_username_or_email_in_use(string username, string email, string expected)
    {
        // Arrange
        await RegisterAsync("maria", "maria@example.com");

        // Act
        var result = await RegisterAsync(username, email);

        // Assert
        Assert.That(result.Error, Is.EqualTo(expected));
        Assert.That(result.User, Is.Null);
    }

    [TestCase("maria")]
    [TestCase("@Maria")]
    [TestCase("maria@example.com")]
    [TestCase(" MARIA@EXAMPLE.COM ")]
    public async Task FindAsync_accepts_a_username_or_an_email(string identifier)
    {
        // Arrange
        await RegisterAsync("maria", "maria@example.com");
        await RegisterAsync("jose", "jose@example.com");
        await using var db = _database.Open();

        // Act
        var found = await Service(db).FindAsync(identifier);

        // Assert
        Assert.That(found?.Username, Is.EqualTo("maria"));
    }

    [Test]
    public async Task Update_changes_the_username_and_email()
    {
        // Arrange
        var student = (await RegisterAsync("maria", "maria@example.com")).User!;

        // Act
        var result = await UpdateAsync(student.Id, "maria_liz", "liz@example.com");

        // Assert
        await using var db = _database.Open();
        var saved = await db.Users.SingleAsync();
        Assert.That(result.Error, Is.Null);
        Assert.That((saved.Username, saved.Email), Is.EqualTo(("maria_liz", "liz@example.com")));
    }

    [Test]
    public async Task Update_refuses_another_students_username()
    {
        // Arrange
        await RegisterAsync("jose", "jose@example.com");
        var student = (await RegisterAsync("maria", "maria@example.com")).User!;

        // Act
        var result = await UpdateAsync(student.Id, "Jose", "maria@example.com");

        // Assert
        Assert.That(result.Error, Is.EqualTo("That username is already taken."));
    }

    [Test]
    public async Task Update_lets_a_student_keep_their_own_username()
    {
        // Arrange
        var student = (await RegisterAsync("maria", "maria@example.com")).User!;

        // Act
        var result = await UpdateAsync(student.Id, "Maria", "maria@example.com");

        // Assert
        Assert.That(result.User?.Username, Is.EqualTo("Maria"));
    }

    [Test]
    public async Task Delete_removes_the_account_and_everything_that_belongs_to_it()
    {
        // Arrange
        var student = (await RegisterAsync("maria", "maria@example.com")).User!;
        var friend = (await RegisterAsync("jose", "jose@example.com")).User!;
        var workspace = Sample.Workspace(Sample.Subject());
        workspace.Todos = [Sample.Task("t1", "Finish the ERD", "s1")];
        workspace.Tracks = [Sample.Track("j1", "s1")];
        await using (var db = _database.Open())
        {
            await new WorkspaceService(db, new TestClock()).SaveAsync(student.Id, workspace);
            await new FriendService(db, new TestClock()).RequestAsync(friend.Id, student.Id);
        }

        // Act
        await using (var db = _database.Open()) await Service(db).DeleteAsync(student.Id);

        // Assert
        await using var after = _database.Open();
        Assert.That(await after.Users.Select(u => u.Username).ToListAsync(), Is.EqualTo(new[] { "jose" }));
        Assert.That(await after.Subjects.CountAsync(), Is.Zero);
        Assert.That(await after.TodoTasks.CountAsync(), Is.Zero);
        Assert.That(await after.JourneyTracks.CountAsync(), Is.Zero);
        Assert.That(await after.Friendships.CountAsync(), Is.Zero);
    }

    private static AccountService Service(Data.ApplicationDbContext db) => new(db, new PasswordHasher<User>(), new TestClock());

    private async Task<AccountResult> RegisterAsync(string username, string email)
    {
        await using var db = _database.Open();
        return await Service(db).RegisterAsync(new RegisterRequest { Username = username, Email = email, Password = "secret123" });
    }

    private async Task<AccountResult> UpdateAsync(int userId, string username, string email)
    {
        await using var db = _database.Open();
        return await Service(db).UpdateAsync(userId, new UpdateAccountRequest { Username = username, Email = email });
    }
}
