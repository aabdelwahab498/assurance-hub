using Asap.Application.Abstractions;
using Asap.Modules.Identity.Contracts;
using Asap.Modules.Identity.Domain;
using Asap.Shared.Abstractions;
using Asap.Shared.Results;

namespace Asap.Modules.Identity.Application.Commands;

/// <summary>
/// Exchanges a refresh token for a new token pair. The presented refresh secret is always rotated,
/// so a stolen token stops working the moment the legitimate client refreshes.
/// </summary>
public sealed record RefreshTokenCommand(string RefreshToken) : ICommand<AuthenticationResultDto>;

internal sealed class RefreshTokenHandler(
    IUserStore users,
    ISessionStore sessions,
    ITokenService tokens,
    IUnitOfWork unitOfWork,
    IClock clock)
    : ICommandHandler<RefreshTokenCommand, AuthenticationResultDto>
{
    public async Task<Result<AuthenticationResultDto>> HandleAsync(
        RefreshTokenCommand command,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(command.RefreshToken))
        {
            return IdentityErrors.SessionNotActive();
        }

        var hash = tokens.HashRefreshToken(command.RefreshToken);
        var session = await sessions.FindByRefreshTokenHashAsync(hash, cancellationToken).ConfigureAwait(false);
        if (session is null)
        {
            return IdentityErrors.SessionNotActive();
        }

        var now = clock.UtcNow;
        var active = session.EnsureActive(now);
        if (active.IsFailure)
        {
            return active.Error!;
        }

        var user = await users.FindByIdAsync(session.UserId, cancellationToken).ConfigureAwait(false);
        if (user is null)
        {
            return IdentityErrors.SessionNotActive();
        }

        var canAuthenticate = user.EnsureCanAuthenticate();
        if (canAuthenticate.IsFailure)
        {
            // A suspended account must not be able to keep a live session alive.
            session.Revoke(now);
            await unitOfWork.SaveChangesAsync(cancellationToken).ConfigureAwait(false);
            return canAuthenticate.Error!;
        }

        var refreshToken = tokens.CreateRefreshToken();
        var rotated = session.Rotate(tokens.HashRefreshToken(refreshToken), now, tokens.RefreshTokenLifetime);
        if (rotated.IsFailure)
        {
            return rotated.Error!;
        }

        await unitOfWork.SaveChangesAsync(cancellationToken).ConfigureAwait(false);

        var access = tokens.IssueAccessToken(user);
        return new AuthenticationResultDto(
            user.ToDto(),
            session.Id,
            new TokenPairDto(access.Value, access.ExpiresAt, refreshToken, session.ExpiresAt));
    }
}

/// <summary>Ends the session behind the presented refresh token. Idempotent by design.</summary>
public sealed record LogoutCommand(string RefreshToken) : ICommand;

internal sealed class LogoutHandler(ISessionStore sessions, ITokenService tokens, IUnitOfWork unitOfWork, IClock clock)
    : ICommandHandler<LogoutCommand>
{
    public async Task<Result> HandleAsync(LogoutCommand command, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(command.RefreshToken))
        {
            return Result.Success();
        }

        var session = await sessions
            .FindByRefreshTokenHashAsync(tokens.HashRefreshToken(command.RefreshToken), cancellationToken)
            .ConfigureAwait(false);

        if (session is null)
        {
            // Never disclose whether the token ever existed.
            return Result.Success();
        }

        var revoked = session.Revoke(clock.UtcNow);
        if (revoked.IsFailure)
        {
            return revoked;
        }

        await unitOfWork.SaveChangesAsync(cancellationToken).ConfigureAwait(false);
        return Result.Success();
    }
}
