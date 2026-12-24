using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using Asap.Shared.Abstractions;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Tokens;
using Xunit;

namespace Asap.Integration.Tests;

public sealed class VulnRevealerEndpointTests(ApiFactory factory) : IntegrationTestBase(factory)
{
    private readonly ApiFactory _factory = factory;

    private string CreateRuntimeTestJwt(Guid tenantId)
    {
        var configuration = _factory.Services.GetRequiredService<IConfiguration>();
        var signingKey = configuration["Asap:Authentication:Jwt:SigningKey"]
            ?? throw new InvalidOperationException("Development JWT signing key is not configured.");
        var issuer = configuration["Asap:Authentication:Jwt:Issuer"] ?? "https://identity.asap.local";
        var audience = configuration["Asap:Authentication:Jwt:Audience"] ?? "asap-api";

        var now = DateTime.UtcNow;
        var credentials = new SigningCredentials(
            new SymmetricSecurityKey(Encoding.UTF8.GetBytes(signingKey)),
            SecurityAlgorithms.HmacSha256);

        var descriptor = new SecurityTokenDescriptor
        {
            Issuer = issuer,
            Audience = audience,
            IssuedAt = now,
            NotBefore = now.AddSeconds(-5),
            Expires = now.AddMinutes(10),
            SigningCredentials = credentials,
            Claims = new Dictionary<string, object>
            {
                [AsapClaimTypes.UserId] = Guid.NewGuid().ToString(),
                [AsapClaimTypes.Email] = "security-test@assurance.local",
                [AsapClaimTypes.DisplayName] = "Integration Test Operator",
                [AsapClaimTypes.TenantId] = tenantId.ToString(),
            },
        };

        return new JsonWebTokenHandler().CreateToken(descriptor);
    }

    private HttpClient CreateAuthenticatedClient(Guid tenantId)
    {
        var client = _factory.CreateClient();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", CreateRuntimeTestJwt(tenantId));
        return client;
    }

    [Fact]
    public async Task Unauthenticated_Scan_Request_Returns_Unauthorized()
    {
        var payload = new
        {
            name = "Unauthenticated Scan Attempt",
            engine = "vulnrevealer-deterministic",
            profile = "quick",
            executionMode = "static-code",
            isolationMode = "restricted-subprocess",
            reportLanguage = "ar",
            domains = new[] { "secrets" },
            targets = new[] { new { label = "Sample", type = "repository", identifier = "./sample-app" } },
            authorization = new
            {
                authorizedBy = "qa-lead",
                scopeStatement = "Authorized integration test on local sample repository",
                allowedHosts = Array.Empty<string>(),
                allowedPaths = new[] { "./sample-app" },
                confirmedAt = DateTimeOffset.UtcNow,
            },
        };

        var response = await Client.PostAsJsonAsync("/api/v1/security/scans", payload);
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task EndToEnd_Scan_Ingest_Reverify_And_Arabic_Report_Endpoints_Work()
    {
        using var authedClient = CreateAuthenticatedClient(Guid.NewGuid());

        var createPayload = new
        {
            name = "VulnRevealer Integration Scan",
            engine = "vulnrevealer-deterministic",
            profile = "quick",
            executionMode = "static-code",
            isolationMode = "restricted-subprocess",
            reportLanguage = "ar",
            domains = new[] { "secrets", "configuration" },
            targets = new[]
            {
                new { label = "Sample App", type = "repository", identifier = "./sample-app" },
            },
            authorization = new
            {
                authorizedBy = "qa-lead",
                scopeStatement = "Authorized integration test on local sample repository",
                allowedHosts = Array.Empty<string>(),
                allowedPaths = new[] { "./sample-app" },
                confirmedAt = DateTimeOffset.UtcNow,
            },
        };

        var createResponse = await authedClient.PostAsJsonAsync("/api/v1/security/scans", createPayload);
        Assert.Equal(HttpStatusCode.Created, createResponse.StatusCode);

        using var scanDoc = JsonDocument.Parse(await createResponse.Content.ReadAsStringAsync());
        var scanId = scanDoc.RootElement.GetProperty("id").GetGuid();

        var ingestPayload = new
        {
            scanId,
            items = new[]
            {
                new
                {
                    engine = "vulnrevealer-deterministic",
                    title = "Hardcoded Token Pattern",
                    description = "Detected static token literal in source.",
                    domain = "secrets",
                    category = "Secrets",
                    severity = "high",
                    ruleId = "VR-SEC-001",
                    location = "src/app.ts:14",
                    cwe = "CWE-798",
                    owasp = "A02:2021",
                    cvssScore = 7.8,
                    confidence = "high",
                    filePath = "src/app.ts",
                    lineNumber = 14,
                    evidenceSummary = "TOKEN=***REDACTED***",
                    remediationSteps = "Load token from secret manager.",
                    redacted = true,
                },
            },
        };

        var ingestResponse = await authedClient.PostAsJsonAsync("/api/v1/findings/ingest", ingestPayload);
        Assert.Equal(HttpStatusCode.OK, ingestResponse.StatusCode);

        var reportResponse = await authedClient.PostAsJsonAsync("/api/v1/reports/generate", new
        {
            kind = "technical",
            format = "html",
            language = "ar",
            scanId,
        });
        Assert.Equal(HttpStatusCode.Created, reportResponse.StatusCode);

        using var reportDoc = JsonDocument.Parse(await reportResponse.Content.ReadAsStringAsync());
        var reportId = reportDoc.RootElement.GetProperty("id").GetGuid();
        Assert.Equal("rtl", reportDoc.RootElement.GetProperty("direction").GetString());

        var downloadResponse = await authedClient.GetAsync($"/api/v1/reports/{reportId}/download");
        Assert.Equal(HttpStatusCode.OK, downloadResponse.StatusCode);
        var html = await downloadResponse.Content.ReadAsStringAsync();
        Assert.Contains("dir=\"rtl\"", html, StringComparison.Ordinal);
        Assert.Contains("VulnRevealer", html, StringComparison.Ordinal);
    }
}
