using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Routing;

namespace Asap.Api.Configuration;

/// <summary>
/// URL-segment versioning convention. Modules must attach their endpoints to a versioned group so
/// v1 can never be broken by a later revision. No business route exists yet.
/// </summary>
public static class ApiVersions
{
    public const string V1 = "v1";

    public static readonly IReadOnlyList<string> Supported = [V1];

    public const string Current = V1;

    /// <summary>Creates the <c>/api/{version}</c> group that all module endpoints hang off.</summary>
    public static RouteGroupBuilder MapApiVersion(this IEndpointRouteBuilder endpoints, string version) =>
        endpoints.MapGroup($"/api/{version}").WithGroupName(version);
}
