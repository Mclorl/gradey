using System.Net.Sockets;
using Gradey.Data;
using Gradey.Models;
using Gradey.Services;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using MySqlConnector;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllersWithViews();
builder.Services.AddSingleton<ViteAssetService>();
builder.Services.AddScoped<IPasswordHasher<User>, PasswordHasher<User>>();
builder.Services.AddSingleton(TimeProvider.System);
builder.Services.Configure<LoginSecurityOptions>(builder.Configuration.GetSection("LoginSecurity"));
builder.Services.AddSingleton<ILoginAttemptLimiter, LoginAttemptLimiter>();

var connectionString = builder.Configuration.GetConnectionString("DefaultConnection")
    ?? "Server=localhost;Port=3306;Database=gradey_db;User=root;Password=gradey_password;";

ServerVersion serverVersion;
try
{
    serverVersion = ServerVersion.AutoDetect(connectionString);
}
catch
{
    serverVersion = new MySqlServerVersion(new Version(8, 0, 36));
}

builder.Services.AddDbContext<GradeyDbContext>(options =>
    options.UseMySql(connectionString, serverVersion, mySqlOptions =>
    {
        mySqlOptions.EnableRetryOnFailure(maxRetryCount: 2, maxRetryDelay: TimeSpan.FromSeconds(2), errorNumbersToAdd: null);
    }));

builder.Services.AddAuthentication(CookieAuthenticationDefaults.AuthenticationScheme)
    .AddCookie(options =>
    {
        options.LoginPath = "/Auth/Login";
        options.LogoutPath = "/api/auth/logout";
        options.Cookie.Name = "Gradey.Auth";
        options.Cookie.HttpOnly = true;
        options.Cookie.SameSite = SameSiteMode.Lax;
        options.ExpireTimeSpan = TimeSpan.FromDays(7);
        options.SlidingExpiration = true;
    });

builder.Services.AddDistributedMemoryCache();
builder.Services.AddSession(options =>
{
    options.Cookie.Name = "Gradey.Session";
    options.IdleTimeout = TimeSpan.FromHours(2);
    options.Cookie.HttpOnly = true;
    options.Cookie.IsEssential = true;
});

var app = builder.Build();

// Initialize MySQL tables & seed data automatically when MySQL is reachable
using (var scope = app.Services.CreateScope())
{
    var logger = scope.ServiceProvider.GetRequiredService<ILogger<Program>>();
    var db = scope.ServiceProvider.GetRequiredService<GradeyDbContext>();
    var csb = new MySqlConnectionStringBuilder(connectionString);
    var host = string.IsNullOrWhiteSpace(csb.Server) ? "localhost" : csb.Server;
    var port = (int)(csb.Port == 0 ? 3306 : csb.Port);

    var portOpen = false;
    try
    {
        using var tcp = new TcpClient();
        using var cts = new CancellationTokenSource(TimeSpan.FromSeconds(1));
        await tcp.ConnectAsync(host, port, cts.Token);
        portOpen = true;
    }
    catch
    {
        portOpen = false;
    }

    if (!portOpen)
    {
        logger.LogWarning(
            "MySQL server is not running on {Host}:{Port}. Running in Preview Mode — start MySQL/MariaDB (`docker compose up -d` or `sudo systemctl start mariadb`) to enable database persistence.",
            host,
            port);
    }
    else
    {
        try
        {
            await db.Database.EnsureCreatedAsync();
            await db.Database.ExecuteSqlRawAsync("""
                CREATE TABLE IF NOT EXISTS user_settings (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    user_id INT NOT NULL UNIQUE,
                    username_handle VARCHAR(40) NULL,
                    settings_json LONGTEXT NOT NULL,
                    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                    CONSTRAINT fk_user_settings_user
                        FOREIGN KEY (user_id)
                        REFERENCES users(id)
                        ON DELETE CASCADE
                ) ENGINE=InnoDB;
                """);
            await db.Database.ExecuteSqlRawAsync("""
                CREATE TABLE IF NOT EXISTS user_app_state (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    user_id INT NOT NULL UNIQUE,
                    username VARCHAR(40) NOT NULL DEFAULT '',
                    state_json LONGTEXT NOT NULL,
                    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                    CONSTRAINT fk_user_app_state_user
                        FOREIGN KEY (user_id)
                        REFERENCES users(id)
                        ON DELETE CASCADE
                ) ENGINE=InnoDB;
                """);
            logger.LogInformation("Connected to MySQL ({Host}:{Port}/{Database}) and verified Gradey schema.", host, port, csb.Database);
        }
        catch (Exception ex)
        {
            logger.LogWarning(
                "MySQL is listening on {Host}:{Port} but could not initialize `{Database}`: {Message}",
                host,
                port,
                csb.Database,
                ex.Message);
        }
    }
}

if (!app.Environment.IsDevelopment())
{
    app.UseExceptionHandler("/Home/Error");
    app.UseHsts();
}

app.UseStaticFiles();
app.UseRouting();
app.UseSession();
app.UseAuthentication();
app.UseAuthorization();

app.MapControllerRoute(
    name: "default",
    pattern: "{controller=Home}/{action=Index}/{id?}");

app.Run();
