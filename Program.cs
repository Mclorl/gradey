using Gradey.Data;
using Gradey.Models;
using Gradey.Services;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);
var services = builder.Services;

services.AddControllersWithViews().AddJsonOptions(options => options.JsonSerializerOptions.Converters.Add(GradeyJson.Enums));
services.AddExceptionHandler<ApiExceptionHandler>();

// Database
var connectionString = builder.Configuration.GetConnectionString("DefaultConnection")
    ?? throw new InvalidOperationException("Set ConnectionStrings:DefaultConnection in appsettings.json.");
services.AddDbContext<ApplicationDbContext>(options =>
    options.UseSqlServer(connectionString, sqlServer => sqlServer.EnableRetryOnFailure(2, TimeSpan.FromSeconds(2), null)));

// Application services
services.AddSingleton(TimeProvider.System);
services.AddSingleton<ViteAssetService>();
services.Configure<LoginSecurityOptions>(builder.Configuration.GetSection("LoginSecurity"));
services.AddSingleton<ILoginAttemptLimiter, LoginAttemptLimiter>();
services.AddScoped<IPasswordHasher<User>, PasswordHasher<User>>();
services.AddScoped<IPasswordService, PasswordService>();
services.AddScoped<IAccountService, AccountService>();
services.AddScoped<ISessionService, SessionService>();
services.AddScoped<ISignInService, SignInService>();
services.AddScoped<IWorkspaceService, WorkspaceService>();
services.AddScoped<IFriendService, FriendService>();
services.AddScoped<ICsvExportService, CsvExportService>();
services.AddScoped<IPageModelFactory, PageModelFactory>();

// Security. Every page and endpoint needs a login unless it says [AllowAnonymous].
services.AddAntiforgery(options => options.HeaderName = "X-CSRF-TOKEN");
services.AddScoped<SessionCookieEvents>();
services.AddAuthentication(CookieAuthenticationDefaults.AuthenticationScheme).AddCookie(options =>
{
    options.LoginPath = "/Auth/Login";
    options.Cookie.Name = "Gradey.Auth";
    options.Cookie.HttpOnly = true;
    options.Cookie.SameSite = SameSiteMode.Lax;
    options.ExpireTimeSpan = SessionService.Lifetime;
    options.SlidingExpiration = true;
    options.EventsType = typeof(SessionCookieEvents);
});
services.AddAuthorizationBuilder().SetFallbackPolicy(new AuthorizationPolicyBuilder().RequireAuthenticatedUser().Build());

var app = builder.Build();

if (app.Configuration.GetValue("Database:MigrateOnStartup", true))
{
    await app.MigrateDatabaseAsync();
}

app.UseExceptionHandler("/Home/Error");
if (!app.Environment.IsDevelopment())
{
    app.UseHsts();
}

app.UseStaticFiles();
app.UseRouting();
app.UseAuthentication();
app.UseAuthorization();

app.MapControllerRoute(
    name: "default",
    pattern: "{controller=Home}/{action=Index}/{id?}");

app.Run();
