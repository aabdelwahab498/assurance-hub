using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace Asap.Infrastructure.Persistence;

/// <summary>
/// The single EF Core context for the modular monolith. It declares no <c>DbSet</c> because no entity
/// exists yet: bounded contexts contribute their configurations from Volume 3 onward by dropping
/// <see cref="IEntityTypeConfiguration{TEntity}"/> implementations into their module folder — this
/// context discovers them from the Modules assembly at model-build time.
/// </summary>
public sealed class PlatformDbContext(DbContextOptions<PlatformDbContext> options, IOptions<DatabaseOptions> settings)
    : DbContext(options)
{
    private readonly DatabaseOptions _settings = settings.Value;

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);
        modelBuilder.HasDefaultSchema(_settings.Schema);

        // Module entity configurations are discovered here once modules define them (Volume 3+).
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(PlatformDbContext).Assembly);
    }
}
