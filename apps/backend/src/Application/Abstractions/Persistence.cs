namespace Asap.Application.Abstractions;

/// <summary>An ambient database transaction owned by the caller that opened it.</summary>
public interface ITransaction : IAsyncDisposable
{
    Task CommitAsync(CancellationToken cancellationToken = default);

    Task RollbackAsync(CancellationToken cancellationToken = default);
}

/// <summary>
/// Persistence boundary for the Application layer. Volume 2.2 provides the contract and the EF Core
/// adapter; no aggregate, table or repository exists yet.
/// </summary>
public interface IUnitOfWork
{
    Task<int> SaveChangesAsync(CancellationToken cancellationToken = default);

    Task<ITransaction> BeginTransactionAsync(CancellationToken cancellationToken = default);

    Task<TResult> ExecuteInTransactionAsync<TResult>(
        Func<CancellationToken, Task<TResult>> operation,
        CancellationToken cancellationToken = default);
}

/// <summary>
/// A module's contribution to the persistence model. Modules cannot see the DbContext (it lives in
/// Infrastructure), so they advertise the assembly holding their entity configurations and the
/// context discovers them at model-build time. Keeps the dependency arrow pointing inward.
/// </summary>
public interface IPersistenceModelSource
{
    /// <summary>Module name, for diagnostics.</summary>
    string ModuleName { get; }

    /// <summary>Assembly scanned for <c>IEntityTypeConfiguration</c> implementations.</summary>
    System.Reflection.Assembly ConfigurationAssembly { get; }
}
