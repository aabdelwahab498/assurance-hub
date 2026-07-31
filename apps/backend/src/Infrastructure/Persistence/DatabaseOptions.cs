namespace Asap.Infrastructure.Persistence;

/// <summary>
/// Non-secret database settings bound from <c>Asap:Database</c>. The connection string is supplied by
/// the environment (compose / CI / deployment), never committed.
/// </summary>
public sealed class DatabaseOptions
{
    public const string SectionName = "Asap:Database";

    /// <summary>When false the DbContext is registered but never opens a connection (default for local UI work).</summary>
    public bool Enabled { get; init; }

    public string ConnectionString { get; init; } = string.Empty;

    /// <summary>Schema that owns the migrations history table.</summary>
    public string Schema { get; init; } = "asap";

    public string MigrationsHistoryTable { get; init; } = "__asap_migrations";

    public int CommandTimeoutSeconds { get; init; } = 30;

    public int MaxRetryCount { get; init; } = 3;

    /// <summary>Development convenience only; never enabled outside Development.</summary>
    public bool EnableSensitiveDataLogging { get; init; }
}
