using Microsoft.EntityFrameworkCore;

namespace Gradey.Data;

public static class DatabaseStartup
{
    private const int Attempts = 12;
    private static readonly TimeSpan Wait = TimeSpan.FromSeconds(5);

    /// <summary>Creates or updates the database. Waits up to a minute, since SQL Server takes a while to start.</summary>
    public static async Task MigrateDatabaseAsync(this WebApplication app)
    {
        using var scope = app.Services.CreateScope();
        var database = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>().Database;
        var server = database.GetDbConnection().DataSource;

        for (var attempt = 1; ; attempt++)
        {
            try
            {
                await database.MigrateAsync();
                app.Logger.LogInformation("Connected to SQL Server at {Server}. The database is up to date.", server);
                return;
            }
            catch (Exception ex) when (attempt < Attempts && Services.DatabaseErrors.IsUnavailable(ex))
            {
                app.Logger.LogWarning(
                    "Waiting for SQL Server at {Server} ({Attempt}/{Attempts}). Start it with `docker compose up -d`, or check ConnectionStrings:DefaultConnection.",
                    server, attempt, Attempts);
                await Task.Delay(Wait);
            }
        }
    }
}
