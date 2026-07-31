using Asap.Application.Abstractions;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Diagnostics.HealthChecks;

namespace Asap.Infrastructure.Persistence;

/// <summary>
/// Registers the database runtime. When <c>Asap:Database:Enabled</c> is false the context is still
/// registered (so the graph resolves) but no connection is ever opened and readiness degrades gracefully.
/// </summary>
public static class PersistenceSetup
{
    public const string HealthCheckName = "database";

    public static IServiceCollection AddPlatformPersistence(this IServiceCollection services, IConfiguration configuration)
    {
        services.Configure<DatabaseOptions>(configuration.GetSection(DatabaseOptions.SectionName));
        var options = configuration.GetSection(DatabaseOptions.SectionName).Get<DatabaseOptions>() ?? new DatabaseOptions();

        services.AddDbContext<PlatformDbContext>(builder =>
        {
            if (options.Enabled && !string.IsNullOrWhiteSpace(options.ConnectionString))
            {
                builder.UseNpgsql(options.ConnectionString, npgsql =>
                {
                    npgsql.MigrationsHistoryTable(options.MigrationsHistoryTable, options.Schema);
                    npgsql.CommandTimeout(options.CommandTimeoutSeconds);
                    npgsql.EnableRetryOnFailure(options.MaxRetryCount);
                });
            }
            else
            {
                // No provider is configured on purpose: the context resolves, but any query fails fast
                // instead of silently hitting a fabricated store.
                builder.UseNpgsql();
            }

            builder.EnableSensitiveDataLogging(options.EnableSensitiveDataLogging);
        });

        // Modules resolve the base DbContext so they never take a dependency on Infrastructure.
        services.AddScoped<DbContext>(sp => sp.GetRequiredService<PlatformDbContext>());
        services.AddScoped<IUnitOfWork, EfUnitOfWork>();

        services.AddHealthChecks().AddCheck<DatabaseHealthCheck>(
            HealthCheckName,
            failureStatus: HealthStatus.Unhealthy,
            tags: ["ready", "infrastructure"]);

        return services;
    }
}
