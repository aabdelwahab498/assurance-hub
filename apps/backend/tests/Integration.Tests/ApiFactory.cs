using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.Hosting;
using Xunit;

namespace Asap.Integration.Tests;

/// <summary>
/// Boots the real host in-memory. No external dependency is required because none is wired,
/// which is exactly what this volume must prove.
/// </summary>
public sealed class ApiFactory : WebApplicationFactory<Program>
{
    protected override IHost CreateHost(IHostBuilder builder)
    {
        builder.UseEnvironment("Development");
        return base.CreateHost(builder);
    }
}

[CollectionDefinition(nameof(ApiCollection))]
public sealed class ApiCollection : ICollectionFixture<ApiFactory>;

/// <summary>Base class for integration tests; owns the shared host and a configured client.</summary>
[Collection(nameof(ApiCollection))]
public abstract class IntegrationTestBase(ApiFactory factory)
{
    protected HttpClient Client { get; } = factory.CreateClient();
}
