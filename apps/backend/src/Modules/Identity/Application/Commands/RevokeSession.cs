using Asap.Application.Abstractions;
using Asap.Modules.Identity.Domain;
using Asap.Shared.Abstractions;
using Asap.Shared.Results;

namespace Asap.Modules.Identity.Application.Commands;

/// <summary>
/// Revokes a single session. A caller may only revoke a session they own — the check lives here and
/// not in a permission policy, because RBAC does not exist yet and must not be faked.
/// </summary>
public sealed record RevokeSessionCommand(Guid SessionId, Guid RequestedByUserId) : ICommand;

internal sealed class RevokeSessionHandler(ISessionStore sessions, IUnitOfWork unitOfWork, IClock clock)
    : ICommandHandler<RevokeSessionCommand>
{
    public async Task<Result> HandleAsync(RevokeSessionCommand command, CancellationToken cancellationToken = default)
    {
        var session = await sessions.FindByIdAsync(command.SessionId, cancellationToken).ConfigureAwait(false);
        if (session is null)
        {
            return Result.Failure(IdentityErrors.SessionNotFound());
        }

        if (session.UserId != command.RequestedByUserId)
        {
            return Result.Failure(IdentityErrors.SessionNotOwned());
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
