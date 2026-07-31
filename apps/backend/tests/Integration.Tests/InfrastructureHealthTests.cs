using System.Net;
using System.Text.Json;
using Xunit;

namespace Asap.Integration.Tests;

/// <summary>
/// Verifies the Volume 2.2 readiness contract: readiness enumerates the infrastructure probes and
/// stays healthy when database, cache and broker are disabled for the environment.
/// </summary>
public sealed class InfrastructureHealthTests(ApiFactory factory) : IntegrationTestBase(factory)
{
    [Fact]
    public async Task Readiness_Reports_Every_Infrastructure_Probe()
    {
        var response = await Client.GetAsync("/health/ready");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        using var document = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        var names = document.RootElement.GetProperty("checks")
            .EnumerateArray()
            .Select(entry => entry.GetProperty("name").GetString())
            .ToArray();

        Assert.Contains("application", names);
        Assert.Contains("database", names);
        Assert.Contains("cache", names);
        Assert.Contains("messaging", names);
    }

    [Fact]
    public async Task Liveness_Does_Not_Probe_External_Dependencies()
    {
        var response = await Client.GetAsync("/health/live");
        using var document = JsonDocument.Parse(await response.Content.ReadAsStringAsync());

        var names = document.RootElement.GetProperty("checks")
            .EnumerateArray()
            .Select(entry => entry.GetProperty("name").GetString() ?? string.Empty)
            .ToArray();

        Assert.Equal(new[] { "application" }, names);
    }

    [Fact]
    public async Task Disabled_Infrastructure_Degrades_Gracefully()
    {
        var response = await Client.GetAsync("/health/ready");
        using var document = JsonDocument.Parse(await response.Content.ReadAsStringAsync());

        Assert.Equal("healthy", document.RootElement.GetProperty("status").GetString());
        Assert.All(
            document.RootElement.GetProperty("checks").EnumerateArray(),
            entry => Assert.Equal("healthy", entry.GetProperty("status").GetString()));
    }
}
