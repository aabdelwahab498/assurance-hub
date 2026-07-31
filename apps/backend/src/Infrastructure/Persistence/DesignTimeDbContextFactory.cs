using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;
using Microsoft.Extensions.Options;

namespace Asap.Infrastructure.Persistence;

/// <summary>
/// Migration tooling entry point: <c>dotnet ef migrations add &lt;Name&gt; -p src/Infrastructure -s src/Api</c>.
/// It reads <c>ASAP_DATABASE_CONNECTIONSTRING</c> so no connection string is ever committed.
/// No migration exists yet — the platform owns zero tables in Volume 2.2.
/// </summary>
public sealed class DesignTimeDbContextFactory : IDesignTimeDbContextFactory<PlatformDbContext>
{
    public PlatformDbContext CreateDbContext(string[] args)
    {
        var connectionString = Environment.GetEnvironmentVariable("ASAP_DATABASE_CONNECTIONSTRING")
            ?? "Host=localhost;Port=5432;Database=asap;Username=asap;Password=asap";

        var settings = new DatabaseOptions { Enabled = true, ConnectionString = connectionString };

        var builder = new DbContextOptionsBuilder<PlatformDbContext>()
            .UseNpgsql(connectionString, npgsql =>
                npgsql.MigrationsHistoryTable(settings.MigrationsHistoryTable, settings.Schema));

        return new PlatformDbContext(builder.Options, Options.Create(settings), []);
    }
}
