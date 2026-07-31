namespace Asap.Shared.Abstractions;

/// <summary>
/// The authenticated principal for the current execution scope.
/// Volume 2 exposes the contract only; identity issuance arrives in Volume 3.
/// </summary>
public interface ICurrentUser
{
    Guid? UserId { get; }
    string? Email { get; }
    string? DisplayName { get; }
    bool IsAuthenticated { get; }
    IReadOnlyDictionary<string, string[]> Claims { get; }
}

/// <summary>Claim type names shared by the API, the AI platform and the workers.</summary>
public static class AsapClaimTypes
{
    public const string UserId = "sub";
    public const string Email = "email";
    public const string DisplayName = "name";
    public const string TenantId = "asap:tenant";
    public const string WorkspaceId = "asap:workspace";
    public const string Role = "asap:role";
    public const string Permission = "asap:permission";
}
