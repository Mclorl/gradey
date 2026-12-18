using System.Security.Claims;
using Gradey.Models.Dtos;
using Gradey.Models.ViewModels;

namespace Gradey.Services;

public interface IPageModelFactory
{
    /// <summary>Prepares a page. For a signed-in student that includes their account and progress.</summary>
    Task<ReactPageViewModel> CreateAsync(ClaimsPrincipal visitor, string title, PageProps props, CancellationToken cancellation = default);
}

public class PageModelFactory(IAccountService accounts, IWorkspaceService workspaces) : IPageModelFactory
{
    public async Task<ReactPageViewModel> CreateAsync(ClaimsPrincipal visitor, string title, PageProps props, CancellationToken cancellation = default)
    {
        if (visitor.Identity?.IsAuthenticated == true && await accounts.GetAsync(visitor.GetUserId(), cancellation) is { } user)
        {
            props.User = AccountDto.From(user);
            props.Workspace = await workspaces.LoadAsync(user.Id, cancellation);
        }
        return new ReactPageViewModel { Title = title, Props = props };
    }
}
