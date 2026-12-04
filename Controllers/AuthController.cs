using System.Security.Claims;
using System.Text.Json;
using Gradey.Data;
using Gradey.Models;
using Gradey.Models.Dtos;
using Gradey.Models.ViewModels;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Gradey.Controllers;

public class AuthController : Controller
{
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
    };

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
        return RenderAuthView("login", returnUrl);
    }

    [HttpGet("/Auth/Register")]
    [HttpGet("/Auth/SignUp")]
    public IActionResult Register(string? returnUrl = null)
    {
        return RenderAuthView("register", returnUrl);
    }

    private IActionResult RenderAuthView(string mode, string? returnUrl)
    {
        var props = new
        {
            initialMode = mode,
            returnUrl = Url.IsLocalUrl(returnUrl) ? returnUrl : null,
            urls = new
            {
                home = Url.Action("Index", "Home") ?? "/",
                loginApi = "/api/auth/login",
                registerApi = "/api/auth/register",
                classSelection = Url.Action("Index", "ClassSelection") ?? "/ClassSelection",
                loading = Url.Action("Index", "Loading") ?? "/Loading",
            },
        };

        var model = new ReactPageViewModel
        {
            Title = mode == "register" ? "Create an Account — Gradey" : "Welcome to Gradey — Log In",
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

        try
        {
            var exists = await _db.Users.AnyAsync(u => u.Email == normalizedEmail);
            if (exists)
            {
                return Conflict(new { success = false, message = "An account with this email already exists. Try logging in instead." });
            }

            var user = new User
            {
                Email = normalizedEmail,
                Xp = 720,
                Level = 7,
                OverallGrade = 89.20m,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow,
            };
            user.PasswordHash = _passwordHasher.HashPassword(user, request.Password);

            _db.Users.Add(user);
            await _db.SaveChangesAsync();

            await SignInUserAsync(user);

            return Ok(new
            {
                success = true,
                message = "Account created!",
                redirectUrl = "/ClassSelection",
                user = new
                {
                    user.Id,
                    user.Email,
                    user.Nickname,
                    user.Xp,
                    user.Level,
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
                message = "Could not connect to MySQL (`gradey_db`). Start MySQL or check appsettings.json, or continue to preview Class Selection.",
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
                .FirstOrDefault() ?? "Please enter your email and password.";
            return BadRequest(new { success = false, message = error });
        }

        var normalizedEmail = request.Email.Trim().ToLowerInvariant();

        try
        {
            var user = await _db.Users
                .Include(u => u.CharacterClass)
                .FirstOrDefaultAsync(u => u.Email == normalizedEmail);

            if (user is null)
            {
                return Unauthorized(new { success = false, message = "Invalid email or password." });
            }

            var verify = _passwordHasher.VerifyHashedPassword(user, user.PasswordHash, request.Password);
            if (verify == PasswordVerificationResult.Failed)
            {
                return Unauthorized(new { success = false, message = "Invalid email or password." });
            }

            if (verify == PasswordVerificationResult.SuccessRehashNeeded)
            {
                user.PasswordHash = _passwordHasher.HashPassword(user, request.Password);
                user.UpdatedAt = DateTime.UtcNow;
                await _db.SaveChangesAsync();
            }

            await SignInUserAsync(user);

            var redirectUrl = string.IsNullOrWhiteSpace(user.Nickname) || user.CharacterClassId is null
                ? "/ClassSelection"
                : "/Loading?to=/Dashboard";

            return Ok(new
            {
                success = true,
                message = "Welcome back!",
                redirectUrl,
                user = new
                {
                    user.Id,
                    user.Email,
                    user.Nickname,
                    classSlug = user.CharacterClass?.Slug,
                    user.Xp,
                    user.Level,
                },
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "MySQL error while logging in user {Email}", normalizedEmail);
            return StatusCode(503, new
            {
                success = false,
                dbUnavailable = true,
                message = "Could not connect to MySQL (`gradey_db`). Start MySQL or check appsettings.json, or continue to preview Class Selection.",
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

            return Ok(new
            {
                authenticated = true,
                user = new
                {
                    user.Id,
                    user.Email,
                    user.Nickname,
                    user.Xp,
                    user.Level,
                    user.OverallGrade,
                    characterClass = user.CharacterClass is null ? null : new
                    {
                        user.CharacterClass.Slug,
                        user.CharacterClass.Name,
                        user.CharacterClass.IconPath,
                        user.CharacterClass.Tagline,
                    },
                },
            });
        }
        catch
        {
            return Ok(new { authenticated = false, dbUnavailable = true });
        }
    }

    private async Task SignInUserAsync(User user)
    {
        var claims = new List<Claim>
        {
            new(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new(ClaimTypes.Email, user.Email),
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
    }
}
