using Gradey.Models.Dtos;

namespace Gradey.Models.ViewModels;

public class ReactPageViewModel
{
    public required string Title { get; init; }
    public required PageProps Props { get; init; }
}

/// <summary>What the React app starts with. Its TypeScript twin is MvcBootstrap in ClientApp/src/lib/types.ts.</summary>
public class PageProps
{
    public required string InitialPage { get; init; }

    /// <summary>Set for a signed-in student.</summary>
    public AccountDto? User { get; set; }
    public WorkspaceDto? Workspace { get; set; }

    /// <summary>"signin" or "signup" on the login page, and where to go afterwards.</summary>
    public string? AuthMode { get; init; }
    public string? ReturnUrl { get; init; }

    /// <summary>The section the Settings page opens with.</summary>
    public string? InitialTab { get; init; }

    /// <summary>For the loading screen.</summary>
    public int? ForcedVariant { get; init; }
    public string? RedirectTo { get; init; }
    public int? DurationMs { get; init; }
}
