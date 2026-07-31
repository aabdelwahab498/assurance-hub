using Asap.Shared.Results;

namespace Asap.Modules.Identity.Domain;

/// <summary>
/// The identity failure taxonomy. Authentication failures are deliberately indistinguishable
/// (<see cref="InvalidCredentials"/>) so the API can never be used to enumerate accounts.
/// </summary>
public static class IdentityErrors
{
    public static Error UserNotFound(Guid id) =>
        Error.NotFound($"User '{id}' was not found.");

    public static Error EmailAlreadyRegistered() =>
        Error.Conflict("An account with this email already exists.");

    public static Error InvalidCredentials() =>
        new(ErrorCode.Unauthorized, "Invalid email or password.");

    public static Error UserNotActive(UserStatus status) =>
        Error.Forbidden($"The account is {status.ToString().ToLowerInvariant()} and cannot authenticate.");

    public static Error SessionNotFound() =>
        Error.NotFound("Session was not found.");

    public static Error SessionNotActive() =>
        new(ErrorCode.Unauthorized, "The session is expired or revoked.");

    public static Error NotAuthenticated() =>
        new(ErrorCode.Unauthorized, "Authentication is required.");

    public static Error SessionNotOwned() =>
        Error.Forbidden("The session does not belong to the current user.");
}
