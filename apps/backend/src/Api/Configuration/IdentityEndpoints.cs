using Asap.Api.Http;
using Asap.Application.Abstractions;
using Asap.Modules.Identity.Application.Commands;
using Asap.Modules.Identity.Application.Queries;
using Asap.Modules.Identity.Contracts;
using Asap.Shared.Abstractions;
using Asap.Shared.Results;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Routing;

namespace Asap.Api.Configuration;

/// <summary>Wire shapes accepted by the identity endpoints.</summary>
public sealed record LoginRequest(string Email, string Password);

/// <summary>Refresh/logout payload carrying the opaque refresh secret.</summary>
public sealed record RefreshRequest(string RefreshToken);

/// <summary>Profile update payload.</summary>
public sealed record UpdateProfileRequest(string DisplayName);

/// <summary>
/// Identity HTTP surface, attached to the versioned API group. Endpoints only translate HTTP to
/// commands and queries: no identity rule lives here.
/// </summary>
public static class IdentityEndpoints
{
    public static RouteGroupBuilder MapIdentityEndpoints(this RouteGroupBuilder api)
    {
        var auth = api.MapGroup("/auth").WithTags("Authentication");

        auth.MapPost("/login", async (
            LoginRequest request,
            HttpContext http,
            ICommandDispatcher dispatcher,
            CancellationToken cancellationToken) =>
        {
            var command = new LoginCommand(
                request.Email,
                request.Password,
                http.Request.Headers.UserAgent.ToString());

            var result = await dispatcher
                .SendAsync<LoginCommand, AuthenticationResultDto>(command, cancellationToken)
                .ConfigureAwait(false);

            return result.ToHttpResult(http);
        })
        .WithName("Login")
        .WithSummary("Authenticates with email and password and opens a refresh session.");

        auth.MapPost("/refresh", async (
            RefreshRequest request,
            HttpContext http,
            ICommandDispatcher dispatcher,
            CancellationToken cancellationToken) =>
        {
            var result = await dispatcher
                .SendAsync<RefreshTokenCommand, AuthenticationResultDto>(
                    new RefreshTokenCommand(request.RefreshToken),
                    cancellationToken)
                .ConfigureAwait(false);

            return result.ToHttpResult(http);
        })
        .WithName("RefreshToken")
        .WithSummary("Rotates a refresh token and issues a new access token.");

        auth.MapPost("/logout", async (
            RefreshRequest request,
            HttpContext http,
            ICommandDispatcher dispatcher,
            CancellationToken cancellationToken) =>
        {
            var result = await dispatcher
                .SendAsync(new LogoutCommand(request.RefreshToken), cancellationToken)
                .ConfigureAwait(false);

            return result.ToHttpResult(http);
        })
        .WithName("Logout")
        .WithSummary("Revokes the session behind the presented refresh token.");

        var users = api.MapGroup("/users").WithTags("Users").RequireAuthorization();

        users.MapGet("/me", async (
            HttpContext http,
            ICurrentUser currentUser,
            IQueryDispatcher dispatcher,
            CancellationToken cancellationToken) =>
        {
            if (currentUser.UserId is not { } userId)
            {
                return Unauthenticated(http);
            }

            var result = await dispatcher
                .QueryAsync<GetUserByIdQuery, UserDto>(new GetUserByIdQuery(userId), cancellationToken)
                .ConfigureAwait(false);

            return result.ToHttpResult(http);
        })
        .WithName("GetCurrentUser")
        .WithSummary("Returns the authenticated user's profile.");

        users.MapPut("/me", async (
            UpdateProfileRequest request,
            HttpContext http,
            ICurrentUser currentUser,
            ICommandDispatcher dispatcher,
            CancellationToken cancellationToken) =>
        {
            if (currentUser.UserId is not { } userId)
            {
                return Unauthenticated(http);
            }

            var result = await dispatcher
                .SendAsync<UpdateUserProfileCommand, UserDto>(
                    new UpdateUserProfileCommand(userId, request.DisplayName),
                    cancellationToken)
                .ConfigureAwait(false);

            return result.ToHttpResult(http);
        })
        .WithName("UpdateCurrentUser")
        .WithSummary("Updates the authenticated user's profile.");

        users.MapGet("/me/sessions", async (
            HttpContext http,
            ICurrentUser currentUser,
            IQueryDispatcher dispatcher,
            CancellationToken cancellationToken) =>
        {
            if (currentUser.UserId is not { } userId)
            {
                return Unauthenticated(http);
            }

            var result = await dispatcher
                .QueryAsync<ListUserSessionsQuery, IReadOnlyList<SessionDto>>(
                    new ListUserSessionsQuery(userId),
                    cancellationToken)
                .ConfigureAwait(false);

            return result.ToHttpResult(http);
        })
        .WithName("ListCurrentUserSessions")
        .WithSummary("Lists the authenticated user's sessions.");

        users.MapDelete("/me/sessions/{sessionId:guid}", async (
            Guid sessionId,
            HttpContext http,
            ICurrentUser currentUser,
            ICommandDispatcher dispatcher,
            CancellationToken cancellationToken) =>
        {
            if (currentUser.UserId is not { } userId)
            {
                return Unauthenticated(http);
            }

            var result = await dispatcher
                .SendAsync(new RevokeSessionCommand(sessionId, userId), cancellationToken)
                .ConfigureAwait(false);

            return result.ToHttpResult(http);
        })
        .WithName("RevokeCurrentUserSession")
        .WithSummary("Revokes one of the authenticated user's sessions.");

        return api;
    }

    private static IResult Unauthenticated(HttpContext http) =>
        Result.Failure(new Error(ErrorCode.Unauthorized, "Authentication is required.")).ToHttpResult(http);
}
