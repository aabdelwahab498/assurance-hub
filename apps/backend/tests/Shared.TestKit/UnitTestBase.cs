using Asap.Shared.Abstractions;

namespace Asap.Shared.TestKit;

/// <summary>
/// Base class for unit tests. Supplies deterministic ambient contexts so no test depends on
/// wall-clock time, a real tenant, or an authenticated principal.
/// </summary>
public abstract class UnitTestBase
{
    protected FixedClock Clock { get; } = FixedClock.Default;

    protected ICorrelationContext Correlation { get; } = new FakeCorrelationContext();

    protected ITenantContext Tenant { get; } = new FakeTenantContext();

    protected IPermissionContext Permissions { get; } = new FakePermissionContext();
}
