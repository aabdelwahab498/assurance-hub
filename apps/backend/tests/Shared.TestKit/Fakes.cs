using Asap.Shared.Abstractions;

namespace Asap.Shared.TestKit;

/// <summary>Deterministic clock for tests. Never returns wall-clock time.</summary>
public sealed class FixedClock(DateTimeOffset now) : IClock
{
    public static FixedClock Default => new(new DateTimeOffset(2026, 1, 1, 0, 0, 0, TimeSpan.Zero));

    public DateTimeOffset UtcNow { get; private set; } = now;

    public void Advance(TimeSpan by) => UtcNow = UtcNow.Add(by);
}

/// <summary>Correlation scope with a stable id so log assertions are reproducible.</summary>
public sealed class FakeCorrelationContext(Guid? correlationId = null) : ICorrelationContext
{
    public Guid CorrelationId { get; } = correlationId ?? Guid.Parse("11111111-1111-1111-1111-111111111111");

    public Guid? CausationId => null;

    public string? TraceId => "00000000000000000000000000000001";
}

/// <summary>Tenant scope for unit tests.</summary>
public sealed class FakeTenantContext(Guid? tenantId = null, Guid? workspaceId = null) : ITenantContext
{
    public Guid TenantId { get; } = tenantId ?? Guid.Parse("22222222-2222-2222-2222-222222222222");

    public Guid? WorkspaceId { get; } = workspaceId;

    public bool IsResolved => TenantId != Guid.Empty;
}

/// <summary>Permission scope seeded with an explicit permission set.</summary>
public sealed class FakePermissionContext(params string[] permissions) : IPermissionContext
{
    public Guid? UserId => Guid.Parse("33333333-3333-3333-3333-333333333333");

    public IReadOnlyCollection<string> Roles => ["engineer"];

    public IReadOnlyCollection<string> Permissions => permissions;

    public bool Has(string permission) => permissions.Contains(permission);
}

/// <summary>Collects log calls so behaviour tests can assert on them.</summary>
public sealed class RecordingLogger<T> : IAppLogger<T>
{
    public List<string> Entries { get; } = [];

    public void Debug(string message, params object?[] args) => Entries.Add($"debug:{message}");

    public void Information(string message, params object?[] args) => Entries.Add($"info:{message}");

    public void Warning(string message, params object?[] args) => Entries.Add($"warn:{message}");

    public void Error(Exception? exception, string message, params object?[] args) => Entries.Add($"error:{message}");
}
