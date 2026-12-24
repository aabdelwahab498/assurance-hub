using System.Text.Json;
using Asap.Modules.Findings.Application.Commands;
using Asap.Modules.Findings.Contracts;
using Asap.Modules.Findings.Domain;
using Asap.Modules.Findings.Infrastructure.Persistence;
using Asap.Modules.Reports.Application;
using Asap.Modules.Reports.Application.Commands;
using Asap.Modules.Reports.Domain;
using Asap.Modules.Reports.Infrastructure.Persistence;
using Asap.Modules.Security.Application.Commands;
using Asap.Modules.Security.Contracts;
using Asap.Modules.Security.Domain;
using Asap.Modules.Security.Infrastructure.Persistence;
using Asap.Shared.Abstractions;
using Asap.Shared.TestKit;
using Xunit;

namespace Asap.Unit.Tests;

public sealed class VulnRevealerModuleTests
{
    private sealed class StubUnitOfWork : Asap.Application.Abstractions.IUnitOfWork
    {
        public Task<int> SaveChangesAsync(CancellationToken cancellationToken = default) => Task.FromResult(1);

        public Task<Asap.Application.Abstractions.ITransaction> BeginTransactionAsync(CancellationToken cancellationToken = default) =>
            throw new NotSupportedException();

        public Task<TResult> ExecuteInTransactionAsync<TResult>(
            Func<CancellationToken, Task<TResult>> operation,
            CancellationToken cancellationToken = default) => operation(cancellationToken);
    }

    private sealed class RecordingMessageBus : IMessageBus
    {
        public List<(string Topic, object Message)> Published { get; } = [];

        public Task PublishAsync<TMessage>(TMessage message, PublishOptions? options = null, CancellationToken cancellationToken = default)
            where TMessage : class
        {
            Published.Add((options?.Topic ?? typeof(TMessage).Name, message));
            return Task.CompletedTask;
        }

        public Task SubscribeAsync(
            SubscriptionOptions options,
            Func<MessageEnvelope, CancellationToken, Task<MessageOutcome>> handler,
            CancellationToken cancellationToken = default) => Task.CompletedTask;

        public Task RetryAsync(MessageEnvelope envelope, CancellationToken cancellationToken = default) => Task.CompletedTask;

        public Task DeadLetterAsync(MessageEnvelope envelope, string reason, CancellationToken cancellationToken = default) => Task.CompletedTask;
    }

    [Fact]
    public void ScopeGuard_Rejects_Missing_Authorization_And_Ssrf_Targets()
    {
        var webTargets = new[] { new ScanTargetSpec("Metadata", "url", "http://169.254.169.254/latest/meta-data") };
        var noAuth = ScanScopeGuard.Validate(VulnRevealerMode.PassiveWebApi, webTargets, null);
        Assert.True(noAuth.IsFailure);

        var auth = new ScanAuthorizationAttestation(
            "security-lead",
            "Authorized staging passive review",
            ["169.254.169.254", "staging.example.com"],
            [],
            DateTimeOffset.UtcNow);

        var ssrfBlocked = ScanScopeGuard.Validate(VulnRevealerMode.PassiveWebApi, webTargets, auth);
        Assert.True(ssrfBlocked.IsFailure);

        var safeWebTarget = new[] { new ScanTargetSpec("Staging API", "api", "https://staging.example.com/v1") };
        var allowed = ScanScopeGuard.Validate(VulnRevealerMode.PassiveWebApi, safeWebTarget, auth);
        Assert.True(allowed.IsSuccess);
    }

    [Fact]
    public void ScopeGuard_Rejects_Path_Traversal_For_Local_Code()
    {
        var auth = new ScanAuthorizationAttestation(
            "security-lead",
            "Authorized repository audit",
            [],
            ["./src"],
            DateTimeOffset.UtcNow);

        var traversal = ScanScopeGuard.Validate(
            VulnRevealerMode.StaticCode,
            [new ScanTargetSpec("Bad", "repository", "../outside")],
            auth);
        Assert.True(traversal.IsFailure);

        var ok = ScanScopeGuard.Validate(
            VulnRevealerMode.StaticCode,
            [new ScanTargetSpec("Repo", "repository", "./src/app")],
            auth);
        Assert.True(ok.IsSuccess);
    }

    [Fact]
    public async Task CreateScan_And_Ingest_Deduplicates_And_Generates_Arabic_Rtl_And_Sarif_Reports()
    {
        var tenantId = Guid.NewGuid();
        var clock = new FixedClock(new DateTimeOffset(2026, 12, 23, 12, 0, 0, TimeSpan.Zero));
        var uow = new StubUnitOfWork();
        var bus = new RecordingMessageBus();
        var scanStore = new InMemorySecurityScanStore();
        var findingStore = new InMemoryFindingStore();
        var reportStore = new InMemoryReportStore();

        var createScanHandler = new CreateSecurityScanHandler(scanStore, uow, bus, clock);
        var auth = new ScanAuthorizationDto(
            "security-lead",
            "Authorized hybrid security baseline",
            ["staging.example.com"],
            ["./app"],
            clock.UtcNow);

        var scanResult = await createScanHandler.HandleAsync(new CreateSecurityScanCommand(
            tenantId,
            "VulnRevealer Baseline",
            "vulnrevealer-deterministic",
            "quick",
            "hybrid-safe",
            "restricted-subprocess",
            "ar",
            ["secrets", "web"],
            [
                new ScanTargetDto("App Code", "repository", "./app/backend"),
                new ScanTargetDto("Staging Web", "url", "https://staging.example.com"),
            ],
            auth,
            "operator"));

        Assert.True(scanResult.IsSuccess);
        Assert.Single(bus.Published);
        Assert.Equal("scan.security", bus.Published[0].Topic);

        var ingestHandler = new IngestFindingsHandler(findingStore, uow, clock);
        var findingInput = new IngestFindingInput(
            "vulnrevealer-deterministic",
            null,
            "=HYPERLINK(\"http://evil\") Hardcoded Secret",
            "Detected hardcoded secret pattern.",
            "secrets",
            "Secrets Exposure",
            "critical",
            "VR-SEC-001",
            "src/config.ts:12",
            "CWE-798",
            "A02:2021",
            9.1,
            "high",
            "src/config.ts",
            12,
            null,
            "API_KEY=***REDACTED***",
            "Move secrets into environment vault.");

        var firstIngest = await ingestHandler.HandleAsync(new IngestFindingsCommand(tenantId, scanResult.Value.Id, [findingInput]));
        Assert.True(firstIngest.IsSuccess);
        Assert.Equal(1, firstIngest.Value.Created);
        Assert.Equal(0, firstIngest.Value.Deduplicated);

        var secondIngest = await ingestHandler.HandleAsync(new IngestFindingsCommand(tenantId, scanResult.Value.Id, [findingInput]));
        Assert.True(secondIngest.IsSuccess);
        Assert.Equal(0, secondIngest.Value.Created);
        Assert.Equal(1, secondIngest.Value.Deduplicated);

        var reportHandler = new GenerateSecurityReportHandler(reportStore, scanStore, findingStore, uow, clock);

        var arHtml = await reportHandler.HandleAsync(new GenerateSecurityReportCommand(
            tenantId, "technical", "html", "ar", scanResult.Value.Id, null, "operator"));
        Assert.True(arHtml.IsSuccess);
        Assert.Equal("rtl", arHtml.Value.Direction);

        var storedHtml = await reportStore.FindByIdAsync(tenantId, arHtml.Value.Id);
        Assert.NotNull(storedHtml);
        Assert.Contains("dir=\"rtl\"", storedHtml.ContentBody, StringComparison.Ordinal);
        Assert.Contains("الملخص التنفيذي", storedHtml.ContentBody, StringComparison.Ordinal);

        var sarifReport = await reportHandler.HandleAsync(new GenerateSecurityReportCommand(
            tenantId, "technical", "sarif", "ar", scanResult.Value.Id, null, "operator"));
        Assert.True(sarifReport.IsSuccess);
        var storedSarif = await reportStore.FindByIdAsync(tenantId, sarifReport.Value.Id);
        Assert.NotNull(storedSarif);
        using var sarifDoc = JsonDocument.Parse(storedSarif.ContentBody);
        Assert.Equal("2.1.0", sarifDoc.RootElement.GetProperty("version").GetString());

        var csv = VulnRevealerReportComposer.CsvSafe("=HYPERLINK(\"http://evil\")");
        Assert.StartsWith("\"'=", csv, StringComparison.Ordinal);
    }

    [Fact]
    public async Task Reverify_Transitions_Finding_To_Resolved_On_Pass()
    {
        var tenantId = Guid.NewGuid();
        var clock = new FixedClock(new DateTimeOffset(2026, 12, 23, 13, 0, 0, TimeSpan.Zero));
        var uow = new StubUnitOfWork();
        var bus = new RecordingMessageBus();
        var scanStore = new InMemorySecurityScanStore();
        var findingStore = new InMemoryFindingStore();

        var baselineScanId = Guid.NewGuid();
        var ingest = new IngestFindingsHandler(findingStore, uow, clock);
        var ingested = await ingest.HandleAsync(new IngestFindingsCommand(
            tenantId,
            baselineScanId,
            [
                new IngestFindingInput(
                    "vulnrevealer-deterministic",
                    null,
                    "Missing HSTS header",
                    "Strict-Transport-Security header was absent.",
                    "web",
                    "Security Headers",
                    "medium",
                    "VR-WEB-HSTS",
                    "https://staging.example.com",
                    "CWE-319",
                    "A05:2021",
                    5.3),
            ]));

        var findingId = ingested.Value.Findings[0].Id;
        var reverifyHandler = new TriggerReverifyScanHandler(scanStore, uow, bus, clock);
        var reverifyScan = await reverifyHandler.HandleAsync(new TriggerReverifyScanCommand(
            tenantId,
            findingId,
            baselineScanId,
            "https://staging.example.com",
            "url",
            new ScanAuthorizationDto("lead", "Authorized re-check", ["staging.example.com"], [], clock.UtcNow),
            "ar",
            "operator"));

        Assert.True(reverifyScan.IsSuccess);
        Assert.Equal("scan.reverify", bus.Published[^1].Topic);

        var verifyHandler = new RecordFindingVerificationHandler(findingStore, uow, clock);
        var verification = await verifyHandler.HandleAsync(new RecordFindingVerificationCommand(
            tenantId,
            findingId,
            baselineScanId,
            reverifyScan.Value.Id,
            "passed",
            "Before: HSTS absent",
            "After: Strict-Transport-Security max-age=31536000 present",
            "vulnrevealer"));

        Assert.True(verification.IsSuccess);
        var updated = await findingStore.FindByIdAsync(tenantId, findingId);
        Assert.NotNull(updated);
        Assert.Equal(FindingStatus.Resolved, updated.Status);
        Assert.Equal(VerificationState.Passed, updated.VerificationState);
    }
}
