using Asap.Application.Abstractions;
using Asap.Modules.Identity.Contracts;
using Asap.Modules.Identity.Domain;
using Asap.Shared.Abstractions;
using Asap.Shared.Results;

namespace Asap.Modules.Identity.Application.Queries;

/// <summary>Resolves a user by identifier. Used by <c>GET /users/me</c> and by admin lookups later.</summary>
public sealed record GetUserByIdQuery(Guid UserId) : IQuery<UserDto>;

internal sealed class GetUserByIdHandler(IUserStore users) : IQueryHandler<GetUserByIdQuery, UserDto>
{
    public async Task<Result<UserDto>> HandleAsync(GetUserByIdQuery query, CancellationToken cancellationToken = default)
    {
        var user = await users.FindByIdAsync(query.UserId, cancellationToken).ConfigureAwait(false);
        return user is null ? IdentityErrors.UserNotFound(query.UserId) : user.ToDto();
    }
}

/// <summary>Lists every session of a user, active or not, so a person can audit their own logins.</summary>
public sealed record ListUserSessionsQuery(Guid UserId) : IQuery<IReadOnlyList<SessionDto>>;

internal sealed class ListUserSessionsHandler(ISessionStore sessions, IClock clock)
    : IQueryHandler<ListUserSessionsQuery, IReadOnlyList<SessionDto>>
{
    public async Task<Result<IReadOnlyList<SessionDto>>> HandleAsync(
        ListUserSessionsQuery query,
        CancellationToken cancellationToken = default)
    {
        var now = clock.UtcNow;
        var found = await sessions.ListForUserAsync(query.UserId, cancellationToken).ConfigureAwait(false);
        return found.Select(session => session.ToDto(now)).ToList();
    }
}
