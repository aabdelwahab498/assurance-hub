namespace Asap.Shared.Abstractions;

/// <summary>Deterministic, testable clock. Never call DateTime.UtcNow directly.</summary>
public interface IClock
{
    DateTimeOffset UtcNow { get; }
}

/// <summary>Structured logging abstraction so the Application layer stays provider-agnostic.</summary>
public interface IAppLogger<out TCategory>
{
    void Debug(string message, params object?[] args);
    void Information(string message, params object?[] args);
    void Warning(string message, params object?[] args);
    void Error(Exception? exception, string message, params object?[] args);
}

/// <summary>Strongly typed configuration access, bound and validated at startup.</summary>
public interface IConfigurationProvider<out TOptions> where TOptions : class
{
    TOptions Value { get; }
}

/// <summary>Ambient request correlation for tracing across API, workers and AI platform.</summary>
public interface ICorrelationContext
{
    Guid CorrelationId { get; }
    Guid? CausationId { get; }
    string? TraceId { get; }
}

/// <summary>Ambient tenant/workspace scope. Every persistence query must be tenant-filtered.</summary>
public interface ITenantContext
{
    Guid TenantId { get; }
    Guid? WorkspaceId { get; }
    bool IsResolved { get; }
}

/// <summary>Authorization surface. Permission strings mirror packages/contracts Permission enum.</summary>
public interface IPermissionContext
{
    Guid? UserId { get; }
    IReadOnlyCollection<string> Roles { get; }
    IReadOnlyCollection<string> Permissions { get; }
    bool Has(string permission);
}
