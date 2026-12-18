using System.Net.Sockets;
using System.Security.Claims;
using System.Text.Json;
using System.Text.RegularExpressions;
using Gradey.Data;
using Gradey.Models;
using Gradey.Models.Dtos;
using Gradey.Models.ViewModels;
using Gradey.Services;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MySqlConnector;

namespace Gradey.Controllers;

public class AuthController : Controller
{
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
    };

    private static readonly Regex UsernameRegex = new("^[a-zA-Z0-9_.]{3,20}$", RegexOptions.Compiled);

    private readonly GradeyDbContext _db;
    private readonly IPasswordHasher<User> _passwordHasher;
    private readonly ILogger<AuthController> _logger;

    public AuthController(
        GradeyDbContext db,
        IPasswordHasher<User> passwordHasher,
        ILogger<AuthController> logger)
    {
        _db = db;
        _passwordHasher = passwordHasher;
        _logger = logger;
    }

    [HttpGet("/Auth/Login")]
    [HttpGet("/Auth")]
    public IActionResult Login(string? returnUrl = null)
    {
        return RenderAuthView("signin", returnUrl);
    }

    [HttpGet("/Auth/Register")]
    [HttpGet("/Auth/SignUp")]
    public IActionResult Register(string? returnUrl = null)
    {
        return RenderAuthView("signup", returnUrl);
    }

    private IActionResult RenderAuthView(string mode, string? returnUrl)
    {
        var props = new
        {
            initialPage = "auth",
            authMode = mode,
            returnUrl = Url.IsLocalUrl(returnUrl) ? returnUrl : null,
            isAuthenticated = User.Identity?.IsAuthenticated ?? false,
        };

        var model = new ReactPageViewModel
        {
            Title = mode == "signup" ? "Create an Account — Gradey" : "Welcome to Gradey — Log In",
            PageName = "auth",
            PropsJson = JsonSerializer.Serialize(props, JsonOptions),
        };

        return View("Index", model);
    }

    [HttpPost("/api/auth/register")]
    public async Task<IActionResult> RegisterApi([FromBody] RegisterRequest request)
    {
        if (!ModelState.IsValid)
        {
            var error = ModelState.Values
                .SelectMany(v => v.Errors)
                .Select(e => e.ErrorMessage)
                .FirstOrDefault() ?? "Please check your registration details.";
            return BadRequest(new { success = false, message = error });
        }

        if (!string.IsNullOrEmpty(request.ConfirmPassword) && request.Password != request.ConfirmPassword)
        {
            return BadRequest(new { success = false, message = "Passwords do not match." });
        }

        var normalizedEmail = request.Email.Trim().ToLowerInvariant();
        var rawUsername = string.IsNullOrWhiteSpace(request.Username)
            ? normalizedEmail.Split('@')[0]
            : request.Username.Trim().TrimStart('@');

        rawUsername = Regex.Replace(rawUsername, "[^a-zA-Z0-9_.]", "");
        if (rawUsername.Length < 3) rawUsername = $"{rawUsername}user";
        if (rawUsername.Length > 20) rawUsername = rawUsername[..20];

        if (!UsernameRegex.IsMatch(rawUsername))
        {
            return BadRequest(new { success = false, message = "Username must be 3–20 letters, numbers, dots or underscores." });
        }

        if (!await CanReachDatabaseFastAsync())
        {
            return StatusCode(503, new
            {
                success = false,
                dbUnavailable = true,
                message = "MySQL offline — switching to local session mode.",
            });
        }

        try
        {
            var emailExists = await _db.Users.AnyAsync(u => u.Email == normalizedEmail);
            if (emailExists)
            {
                return Conflict(new { success = false, message = "An account with this email already exists." });
            }

            var usernameLower = rawUsername.ToLowerInvariant();
            var usernameExists = await _db.UserAppStates.AnyAsync(s => s.Username.ToLower() == usernameLower);
            if (usernameExists)
            {
                return Conflict(new { success = false, message = "That username is already taken." });
            }

            var user = new User
            {
                Email = normalizedEmail,
                Nickname = rawUsername,
                Xp = 0,
                Level = 0,
                OverallGrade = 0.00m,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow,
            };
            user.PasswordHash = _passwordHasher.HashPassword(user, request.Password);

            _db.Users.Add(user);
            await _db.SaveChangesAsync();

            _db.UserAppStates.Add(new UserAppState
            {
                UserId = user.Id,
                Username = rawUsername,
                StateJson = "{}",
                UpdatedAt = DateTime.UtcNow,
            });
            await _db.SaveChangesAsync();

            await SignInUserAsync(user, rawUsername);

            return Ok(new
            {
                success = true,
                message = "Account created!",
                redirectUrl = "/ClassSelection",
                user = new
                {
                    id = user.Id.ToString(),
                    username = rawUsername,
                    email = user.Email,
                    nickname = user.Nickname,
                    xp = user.Xp,
                    level = user.Level,
                    createdAt = user.CreatedAt.ToString("O"),
                },
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "MySQL error while registering user {Email}", normalizedEmail);
            return StatusCode(503, new
            {
                success = false,
                dbUnavailable = true,
                message = "Could not connect to MySQL — continuing in local mode.",
            });
        }
    }

    [HttpPost("/api/auth/login")]
    public async Task<IActionResult> LoginApi([FromBody] LoginRequest request)
    {
        if (!ModelState.IsValid)
        {
            var error = ModelState.Values
                .SelectMany(v => v.Errors)
                .Select(e => e.ErrorMessage)
                .FirstOrDefault() ?? "Please enter your username/email and password.";
            return BadRequest(new { success = false, message = error });
        }

        var identifier = request.Email.Trim().TrimStart('@').ToLowerInvariant();

        if (!await CanReachDatabaseFastAsync())
        {
            return StatusCode(503, new
            {
                success = false,
                dbUnavailable = true,
                message = "MySQL offline — checking local browser accounts.",
            });
        }

        try
        {
            User? user = await _db.Users
                .Include(u => u.CharacterClass)
                .FirstOrDefaultAsync(u => u.Email == identifier);

            UserAppState? appState = null;

            if (user is null)
            {
                appState = await _db.UserAppStates
                    .Include(s => s.User!)
                    .ThenInclude(u => u.CharacterClass)
                    .FirstOrDefaultAsync(s => s.Username.ToLower() == identifier);
                user = appState?.User;
            }
            else
            {
                appState = await _db.UserAppStates.FirstOrDefaultAsync(s => s.UserId == user.Id);
            }

            if (user is null)
            {
                return Unauthorized(new { success = false, message = "No account found with that username or email." });
            }

            var verify = _passwordHasher.VerifyHashedPassword(user, user.PasswordHash, request.Password);
            if (verify == PasswordVerificationResult.Failed)
            {
                return Unauthorized(new { success = false, message = "Incorrect password." });
            }

            if (verify == PasswordVerificationResult.SuccessRehashNeeded)
            {
                user.PasswordHash = _passwordHasher.HashPassword(user, request.Password);
                user.UpdatedAt = DateTime.UtcNow;
                await _db.SaveChangesAsync();
            }

            var username = !string.IsNullOrWhiteSpace(appState?.Username)
                ? appState.Username
                : (user.Email.Split('@')[0]);

            await SignInUserAsync(user, username);

            var redirectUrl = string.IsNullOrWhiteSpace(user.Nickname) || user.CharacterClassId is null
                ? "/ClassSelection"
                : "/Home";

            return Ok(new
            {
                success = true,
                message = "Welcome back!",
                redirectUrl,
                stateJson = appState?.StateJson,
                user = new
                {
                    id = user.Id.ToString(),
                    username,
                    email = user.Email,
                    nickname = user.Nickname,
                    classSlug = user.CharacterClass?.Slug,
                    xp = user.Xp,
                    level = user.Level,
                    createdAt = user.CreatedAt.ToString("O"),
                },
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "MySQL error while logging in user {Identifier}", identifier);
            return StatusCode(503, new
            {
                success = false,
                dbUnavailable = true,
                message = "Could not connect to MySQL — checking local browser accounts.",
            });
        }
    }

    [HttpPost("/api/auth/logout")]
    public async Task<IActionResult> LogoutApi()
    {
        await HttpContext.SignOutAsync(CookieAuthenticationDefaults.AuthenticationScheme);
        HttpContext.Session.Clear();
        return Ok(new { success = true, redirectUrl = "/" });
    }

    [HttpGet("/api/auth/me")]
    public async Task<IActionResult> Me()
    {
        var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!int.TryParse(userIdClaim, out var userId))
        {
            return Ok(new { authenticated = false });
        }

        if (!await CanReachDatabaseFastAsync())
        {
            return Ok(new { authenticated = false, dbUnavailable = true });
        }

        try
        {
            var user = await _db.Users
                .Include(u => u.CharacterClass)
                .AsNoTracking()
                .FirstOrDefaultAsync(u => u.Id == userId);

            if (user is null)
            {
                return Ok(new { authenticated = false });
            }

            var state = await _db.UserAppStates
                .AsNoTracking()
                .FirstOrDefaultAsync(s => s.UserId == userId);

            var username = !string.IsNullOrWhiteSpace(state?.Username)
                ? state.Username
                : (User.FindFirstValue("username") ?? user.Email.Split('@')[0]);

            return Ok(new
            {
                authenticated = true,
                stateJson = state?.StateJson,
                user = new
                {
                    id = user.Id.ToString(),
                    username,
                    email = user.Email,
                    nickname = user.Nickname,
                    xp = user.Xp,
                    level = user.Level,
                    overallGrade = user.OverallGrade,
                    classSlug = user.CharacterClass?.Slug,
                    createdAt = user.CreatedAt.ToString("O"),
                },
            });
        }
        catch
        {
            return Ok(new { authenticated = false, dbUnavailable = true });
        }
    }

    private async Task SignInUserAsync(User user, string username)
    {
        var claims = new List<Claim>
        {
            new(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new(ClaimTypes.Email, user.Email),
            new("username", username),
        };

        if (!string.IsNullOrWhiteSpace(user.Nickname))
        {
            claims.Add(new Claim("nickname", user.Nickname));
        }

        var identity = new ClaimsIdentity(claims, CookieAuthenticationDefaults.AuthenticationScheme);
        var principal = new ClaimsPrincipal(identity);

        await HttpContext.SignInAsync(
            CookieAuthenticationDefaults.AuthenticationScheme,
            principal,
            new AuthenticationProperties { IsPersistent = true });

        await SyncLanguageOnSignInAsync(user);
    }

    /// <summary>
    /// Keeps MySQL and the gradey_lang cookie aligned at sign-in:
    /// a valid cookie wins, otherwise the saved MySQL preference is used.
    /// </summary>
    private async Task SyncLanguageOnSignInAsync(User user)
    {
        try
        {
            var cookie = Request.Cookies[JsonLocalizationService.CookieName];
            var cookieLanguage = JsonLocalizationService.IsSupported(cookie)
                ? JsonLocalizationService.Normalize(cookie)
                : (string?)null;

            var saved = await _db.UserSettings.FirstOrDefaultAsync(s => s.UserId == user.Id);
            var language = cookieLanguage ?? JsonLocalizationService.Normalize(saved?.Language);

            if (saved is null)
            {
                _db.UserSettings.Add(new UserSettings
                {
                    UserId = user.Id,
                    Language = language,
                    TimeZone = "Asia/Manila",
                    SettingsJson = "{}",
                    UpdatedAt = DateTime.UtcNow,
                });
                await _db.SaveChangesAsync();
            }
            else if (cookieLanguage is not null && saved.Language != cookieLanguage)
            {
                saved.Language = cookieLanguage;
                saved.UpdatedAt = DateTime.UtcNow;
                await _db.SaveChangesAsync();
            }

            Response.Cookies.Append(
                JsonLocalizationService.CookieName,
                language,
                JsonLocalizationService.LanguageCookie());
        }
        catch (Exception ex)
        {
            // Never block sign-in because the preference could not be synced.
            _logger.LogWarning(ex, "Could not sync language for user {UserId} at sign-in.", user.Id);
        }
    }

    private async Task<bool> CanReachDatabaseFastAsync()
    {
        try
        {
            var connStr = _db.Database.GetConnectionString();
            if (string.IsNullOrWhiteSpace(connStr)) return false;

            var csb = new MySqlConnectionStringBuilder(connStr);
            var host = string.IsNullOrWhiteSpace(csb.Server) ? "localhost" : csb.Server;
            var port = (int)(csb.Port == 0 ? 3306 : csb.Port);

            using var tcp = new TcpClient();
            using var cts = new CancellationTokenSource(TimeSpan.FromMilliseconds(300));
            await tcp.ConnectAsync(host, port, cts.Token);
            return await _db.Database.CanConnectAsync();
        }
        catch
        {
            return false;
        }
    }
}
