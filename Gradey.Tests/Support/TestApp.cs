using Gradey.Data;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace Gradey.Tests.Support;

/// <summary>The whole web app, running on a database in memory instead of SQL Server.</summary>
public sealed class TestApp : WebApplicationFactory<Program>
{
    private readonly SqliteConnection _connection = new("DataSource=:memory:");

    public TestApp()
    {
        _connection.Open();
        using var scope = Services.CreateScope();
        scope.ServiceProvider.GetRequiredService<ApplicationDbContext>().Database.EnsureCreated();
    }

    public TestClock Clock { get; } = new();

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");
        builder.UseSetting("Database:MigrateOnStartup", "false");
        builder.ConfigureTestServices(services =>
        {
            services.RemoveAll<DbContextOptions<ApplicationDbContext>>();
            services.RemoveAll<IDbContextOptionsConfiguration<ApplicationDbContext>>();
            services.AddDbContext<ApplicationDbContext>(options => options.UseSqlite(_connection));
            services.AddSingleton<TimeProvider>(Clock);
        });
    }

    /// <summary>A new browser with its own cookies, showing the login page.</summary>
    public async Task<Browser> OpenBrowserAsync(string userAgent = Browser.Firefox)
    {
        var http = CreateClient(new WebApplicationFactoryClientOptions { AllowAutoRedirect = false });
        http.DefaultRequestHeaders.Add("User-Agent", userAgent);
        var browser = new Browser(http);
        await browser.OpenLoginPageAsync();
        return browser;
    }

    /// <summary>A browser in which a new student has just signed up.</summary>
    public async Task<Browser> SignUpAsync(string username, string userAgent = Browser.Firefox)
    {
        var browser = await OpenBrowserAsync(userAgent);
        var response = await browser.SendAsync(HttpMethod.Post, "/api/auth/register", new { username, email = $"{username}@example.com", password = Browser.Password });
        Assert.That(response.IsSuccessStatusCode, Is.True, "Signing up failed");
        return browser;
    }

    public ApplicationDbContext OpenDatabase() =>
        new(new DbContextOptionsBuilder<ApplicationDbContext>().UseSqlite(_connection).Options);

    protected override void Dispose(bool disposing)
    {
        base.Dispose(disposing);
        if (disposing) _connection.Dispose();
    }
}
