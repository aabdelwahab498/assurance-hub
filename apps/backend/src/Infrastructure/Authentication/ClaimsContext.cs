using System.Security.Claims;
using Asap.Shared.Abstractions;
using Microsoft.AspNetCore.Http;

namespace Asap.Infrastructure.Authentication;

/// <summary>
/// Reads the ambient principal into the platform contexts. With authentication disabled the
/// contexts resolve to an anonymous, unresolved scope — never to a fabricated user.
/// </summary>
internal sealed class ClaimsContext(IHttpContextAccessor accessor)
    : ICurrentUser, ITenantContext, IPermissionContext
{
    private ClaimsPrincipal? Principal => accessor.HttpContext?.User;

    public Guid? UserId =>
        Guid.TryParse(Principal?.FindFirstValue(AsapClaimTypes.UserId), out var id) ? id : null;

    public string? Email => Principal?.FindFirstValue(AsapClaimTypes.Email);

    public string? DisplayName => Principal?.FindFirstValue(AsapClaimTypes.DisplayName);

    public bool IsAuthenticated => Principal?.Identity?.IsAuthenticated ?? false;

    public IReadOnlyDictionary<string, string[]> Claims =>
        Principal?.Claims
            .GroupBy(c => c.Type)
            .ToDictionary(g => g.Key, g => g.Select(c => c.Value).ToArray())
        ?? new Dictionary<string, string[]>();

    public Guid TenantId =>
        Guid.TryParse(Principal?.FindFirstValue(AsapClaimTypes.TenantId), out var id) ? id : Guid.Empty;

    public Guid? WorkspaceId =>
        Guid.TryParse(Principal?.FindFirstValue(AsapClaimTypes.WorkspaceId), out var id) ? id : null;

    public bool IsResolved => TenantId != Guid.Empty;

    IReadOnlyCollection<string> IPermissionContext.Roles =>
        Principal?.FindAll(AsapClaimTypes.Role).Select(c => c.Value).ToArray() ?? [];

    public IReadOnlyCollection<string> Permissions =>
        Principal?.FindAll(AsapClaimTypes.Permission).Select(c => c.Value).ToArray() ?? [];

    public bool Has(string permission) => Permissions.Contains(permission);
}
