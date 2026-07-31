using Xunit;

namespace Asap.Integration.Tests;

public sealed class PipelineTests(ApiFactory factory) : IntegrationTestBase(factory)
{
    [Fact]
    public async Task Mints_A_Correlation_Id_When_None_Is_Supplied()
    {
        var response = await Client.GetAsync("/health/live");
        var header = Assert.Single(response.Headers.GetValues("x-correlation-id"));
        Assert.True(Guid.TryParse(header, out _));
    }

    [Fact]
    public async Task Echoes_The_Inbound_Correlation_Id()
    {
        var correlationId = Guid.NewGuid().ToString();
        using var request = new HttpRequestMessage(HttpMethod.Get, "/health/live");
        request.Headers.Add("x-correlation-id", correlationId);

        var response = await Client.SendAsync(request);

        Assert.Equal(correlationId, Assert.Single(response.Headers.GetValues("x-correlation-id")));
    }

    [Fact]
    public async Task Reports_Request_Duration()
    {
        var response = await Client.GetAsync("/health/live");
        var header = Assert.Single(response.Headers.GetValues("x-response-time-ms"));
        Assert.True(double.TryParse(header, System.Globalization.CultureInfo.InvariantCulture, out var elapsed));
        Assert.True(elapsed >= 0);
    }

    [Theory]
    [InlineData("X-Content-Type-Options", "nosniff")]
    [InlineData("X-Frame-Options", "DENY")]
    [InlineData("Referrer-Policy", "no-referrer")]
    public async Task Applies_Security_Headers(string name, string expected)
    {
        var response = await Client.GetAsync("/health/live");
        Assert.Equal(expected, Assert.Single(response.Headers.GetValues(name)));
    }
}
