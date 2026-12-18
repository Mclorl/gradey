using Gradey.Data;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;

namespace Gradey.Tests.Support;

/// <summary>A relational database in memory, so foreign keys and unique indexes apply without SQL Server.</summary>
public sealed class TestDatabase : IDisposable
{
    private readonly SqliteConnection _connection = new("DataSource=:memory:");

    public TestDatabase()
    {
        _connection.Open();
        using var db = Open();
        db.Database.EnsureCreated();
    }

    /// <summary>A new context on the same data. Use a fresh one to check what was really saved.</summary>
    public ApplicationDbContext Open() =>
        new(new DbContextOptionsBuilder<ApplicationDbContext>().UseSqlite(_connection).Options);

    public void Dispose() => _connection.Dispose();
}
