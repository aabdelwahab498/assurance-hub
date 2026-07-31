using Asap.Application.Abstractions;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace Asap.Infrastructure.Persistence;

/// <summary>
/// The single EF Core context for the modular monolith. It declares no <c>DbSet</c> and knows no
/// entity type: bounded contexts contribute their mappings through <see cref="IPersistenceModelSource"/>,
/// which keeps the dependency arrow pointing inward (modules never reference Infrastructure).
/// </summary>
public sealed class PlatformDbContext(
    DbContextOptions<PlatformDbContext> options,
    IOptions<DatabaseOptions> settings,
    IEnumerable<IPersistenceModelSource> modelSources)
    : DbContext(options)
{
    private readonly DatabaseOptions _settings = settings.Value;
    private readonly IReadOnlyList<IPersistenceModelSource> _modelSources = modelSources.ToList();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);
        modelBuilder.HasDefaultSchema(_settings.Schema);

        modelBuilder.ApplyConfigurationsFromAssembly(typeof(PlatformDbContext).Assembly);

        foreach (var assembly in _modelSources.Select(source => source.ConfigurationAssembly).Distinct())
        {
            modelBuilder.ApplyConfigurationsFromAssembly(assembly);
        }
    }
}
