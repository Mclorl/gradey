using System.Net.Sockets;
using System.Security.Claims;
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
builder.Services.AddSingleton<JsonLocalizationService>();
builder.Services.AddScoped<IPasswordHasher<User>, PasswordHasher<User>>();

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
                    language VARCHAR(10) NOT NULL DEFAULT 'en',
                    time_zone VARCHAR(64) NOT NULL DEFAULT 'Asia/Manila',
                    streak_reminders TINYINT(1) NOT NULL DEFAULT 1,
                    notify_deadline TINYINT(1) NOT NULL DEFAULT 1,
                    notify_exam TINYINT(1) NOT NULL DEFAULT 1,
                    notify_achievements TINYINT(1) NOT NULL DEFAULT 1,
                    notify_low_grade TINYINT(1) NOT NULL DEFAULT 1,
                    notify_quests TINYINT(1) NOT NULL DEFAULT 1,
                    auto_calc TINYINT(1) NOT NULL DEFAULT 1,
                    email_notifications TINYINT(1) NOT NULL DEFAULT 0,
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

            // Databases created before the preferences feature keep their data;
            // add only the columns that are missing.
            var preferenceColumns = new (string Name, string Ddl)[]
            {
                ("language", "ALTER TABLE user_settings ADD COLUMN language VARCHAR(10) NOT NULL DEFAULT 'en'"),
                ("time_zone", "ALTER TABLE user_settings ADD COLUMN time_zone VARCHAR(64) NOT NULL DEFAULT 'Asia/Manila'"),
                ("streak_reminders", "ALTER TABLE user_settings ADD COLUMN streak_reminders TINYINT(1) NOT NULL DEFAULT 1"),
                ("notify_deadline", "ALTER TABLE user_settings ADD COLUMN notify_deadline TINYINT(1) NOT NULL DEFAULT 1"),
                ("notify_exam", "ALTER TABLE user_settings ADD COLUMN notify_exam TINYINT(1) NOT NULL DEFAULT 1"),
                ("notify_achievements", "ALTER TABLE user_settings ADD COLUMN notify_achievements TINYINT(1) NOT NULL DEFAULT 1"),
                ("notify_low_grade", "ALTER TABLE user_settings ADD COLUMN notify_low_grade TINYINT(1) NOT NULL DEFAULT 1"),
                ("notify_quests", "ALTER TABLE user_settings ADD COLUMN notify_quests TINYINT(1) NOT NULL DEFAULT 1"),
                ("auto_calc", "ALTER TABLE user_settings ADD COLUMN auto_calc TINYINT(1) NOT NULL DEFAULT 1"),
                ("email_notifications", "ALTER TABLE user_settings ADD COLUMN email_notifications TINYINT(1) NOT NULL DEFAULT 0"),
            };
            foreach (var (column, ddl) in preferenceColumns)
            {
                var exists = await db.Database
                    .SqlQueryRaw<int>(
                        "SELECT COUNT(*) AS Value FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'user_settings' AND column_name = {0}",
                        column)
                    .FirstOrDefaultAsync();
                if (exists == 0)
                {
                    await db.Database.ExecuteSqlRawAsync(ddl);
                }
            }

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

// Resolve the active language once per request:
// gradey_lang cookie -> authenticated user's MySQL Language column -> en.
app.Use(async (context, next) =>
{
    var cookie = context.Request.Cookies[JsonLocalizationService.CookieName];
    var language = JsonLocalizationService.IsSupported(cookie)
        ? JsonLocalizationService.Normalize(cookie)
        : JsonLocalizationService.DefaultLanguage;

    if (!JsonLocalizationService.IsSupported(cookie) &&
        context.User.Identity?.IsAuthenticated == true &&
        int.TryParse(context.User.FindFirstValue(ClaimTypes.NameIdentifier), out var userId))
    {
        try
        {
            var db = context.RequestServices.GetRequiredService<GradeyDbContext>();
            var saved = await db.UserSettings
                .AsNoTracking()
                .Where(s => s.UserId == userId)
                .Select(s => s.Language)
                .FirstOrDefaultAsync();
            if (JsonLocalizationService.IsSupported(saved))
            {
                language = JsonLocalizationService.Normalize(saved);
                context.Response.Cookies.Append(
                    JsonLocalizationService.CookieName,
                    language,
                    JsonLocalizationService.LanguageCookie());
            }
        }
        catch
        {
            // MySQL unavailable: keep English instead of failing the request.
        }
    }

    context.Items[JsonLocalizationService.ItemsKey] = language;
    await next();
});

app.UseAuthorization();

app.MapControllerRoute(
    name: "default",
    pattern: "{controller=Home}/{action=Index}/{id?}");

app.Run();
