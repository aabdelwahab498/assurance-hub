using Asap.Shared.Abstractions;
using Asap.Shared.Results;
using Microsoft.Extensions.Configuration;

namespace Asap.Api.Configuration;

internal static class TenantResolution
{
    public static readonly Guid LocalDevTenantId = Guid.Parse("00000000-0000-0000-0000-000000000001");

    public static Result<(Guid TenantId, string Actor)> Resolve(ICurrentUser currentUser, IConfiguration configuration)
    {
        var jwtEnabled = configuration.GetValue<bool>("Asap:Authentication:Jwt:Enabled");

        if (currentUser.IsAuthenticated)
        {
            if (currentUser.Claims.TryGetValue(AsapClaimTypes.TenantId, out var values) &&
                values.Length > 0 &&
                Guid.TryParse(values[0], out var claimTenant) &&
                claimTenant != Guid.Empty)
            {
                return (claimTenant, currentUser.DisplayName ?? currentUser.Email ?? "authenticated-user");
            }

            if (jwtEnabled)
            {
                return Error.Forbidden("Authenticated principal is missing a valid tenant claim.");
            }
        }

        if (jwtEnabled)
        {
            return new Error(ErrorCode.Unauthorized, "Authentication is required.");
        }

        return (LocalDevTenantId, currentUser.DisplayName ?? currentUser.Email ?? "local-operator");
    }
}
