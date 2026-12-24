using System.Reflection;
using Asap.Application.Abstractions;
using Asap.Modules.Identity.Application;
using Asap.Modules.Identity.Domain;
using Microsoft.EntityFrameworkCore;

namespace Asap.Modules.Identity.Infrastructure.Persistence;

/// <summary>Advertises the Identity entity configurations to the platform DbContext.</summary>
internal sealed class IdentityModelSource : IPersistenceModelSource
{
    public string ModuleName => "Identity";

    public Assembly ConfigurationAssembly => typeof(IdentityModelSource).Assembly;
}

/// <summary>
/// EF Core adapter for <see cref="IUserStore"/>. It depends on the base <see cref="DbContext"/> and
/// not on the concrete platform context, so the module stays free of an Infrastructure reference.
/// </summary>
internal sealed class EfUserStore(DbContext context) : IUserStore
{
    public Task<User?> FindByIdAsync(Guid id, CancellationToken cancellationToken = default) =>
        context.Set<User>().FirstOrDefaultAsync(user => user.Id == id, cancellationToken);

    public Task<User?> FindByEmailAsync(string normalizedEmail, CancellationToken cancellationToken = default) =>
        context.Set<User>().FirstOrDefaultAsync(user => user.Email == normalizedEmail, cancellationToken);

    public Task<bool> EmailExistsAsync(string normalizedEmail, CancellationToken cancellationToken = default) =>
        context.Set<User>().AnyAsync(user => user.Email == normalizedEmail, cancellationToken);

    public async Task AddAsync(User user, CancellationToken cancellationToken = default) =>
        await context.Set<User>().AddAsync(user, cancellationToken).ConfigureAwait(false);
}

/// <summary>EF Core adapter for <see cref="ISessionStore"/>.</summary>
internal sealed class EfSessionStore(DbContext context) : ISessionStore
{
    public Task<UserSession?> FindByIdAsync(Guid id, CancellationToken cancellationToken = default) =>
        context.Set<UserSession>().FirstOrDefaultAsync(session => session.Id == id, cancellationToken);

    public Task<UserSession?> FindByRefreshTokenHashAsync(
        string refreshTokenHash,
        CancellationToken cancellationToken = default) =>
        context.Set<UserSession>()
            .FirstOrDefaultAsync(session => session.RefreshTokenHash == refreshTokenHash, cancellationToken);

    public async Task<IReadOnlyList<UserSession>> ListForUserAsync(
        Guid userId,
        CancellationToken cancellationToken = default) =>
        await context.Set<UserSession>()
            .Where(session => session.UserId == userId)
            .OrderByDescending(session => session.CreatedAt)
            .ToListAsync(cancellationToken)
            .ConfigureAwait(false);

    public async Task AddAsync(UserSession session, CancellationToken cancellationToken = default) =>
        await context.Set<UserSession>().AddAsync(session, cancellationToken).ConfigureAwait(false);
}
