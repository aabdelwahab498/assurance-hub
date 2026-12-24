using Asap.Api.Http;
using Asap.Application.Abstractions;
using Asap.Modules.Security.Application.Commands;
using Asap.Modules.Security.Application.Queries;
using Asap.Modules.Security.Contracts;
using Asap.Shared.Abstractions;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Routing;
using Microsoft.Extensions.Configuration;

namespace Asap.Api.Configuration;

public sealed record CreateSecurityScanHttpRequest(
    string Name,
    string? Engine,
    string? Profile,
    string? ExecutionMode,
    string? IsolationMode,
    string? ReportLanguage,
    IReadOnlyList<string>? Domains,
    IReadOnlyList<ScanTargetDto>? Targets,
    ScanAuthorizationDto? Authorization);

public sealed record TriggerReverifyHttpRequest(
    Guid FindingId,
    Guid? BaselineScanId,
    string? TargetIdentifier,
    string? TargetType,
    ScanAuthorizationDto? Authorization,
    string? ReportLanguage);

public sealed record UpdateSecurityScanResultHttpRequest(
    string Status,
    int Progress,
    string? Phase,
    int Critical,
    int High,
    int Medium,
    int Low,
    int Info,
    int RequestsSent,
    long DurationMs,
    ScanCoverageSummaryDto? CoverageSummary,
    string? FailureReason);

public static class SecurityEndpoints
{
    public static RouteGroupBuilder MapSecurityEndpoints(this RouteGroupBuilder api)
    {
        var group = api.MapGroup("/security/scans").WithTags("Security Scans (VulnRevealer)");

        group.MapGet("/", async (
            string? status,
            string? profile,
            string? search,
            int? page,
            int? pageSize,
            HttpContext http,
            ICurrentUser currentUser,
            IConfiguration configuration,
            IQueryDispatcher dispatcher,
            CancellationToken cancellationToken) =>
        {
            var tenant = TenantResolution.Resolve(currentUser, configuration);
            if (tenant.IsFailure)
            {
                return tenant.ToHttpResult(http);
            }

            var result = await dispatcher
                .QueryAsync<ListSecurityScansQuery, PaginatedDto<SecurityScanDto>>(
                    new ListSecurityScansQuery(tenant.Value.TenantId, status, profile, search, page ?? 1, pageSize ?? 10),
                    cancellationToken)
                .ConfigureAwait(false);

            return result.ToHttpResult(http);
        }).WithName("ListSecurityScans");

        group.MapGet("/queue", async (
            HttpContext http,
            ICurrentUser currentUser,
            IConfiguration configuration,
            IQueryDispatcher dispatcher,
            CancellationToken cancellationToken) =>
        {
            var tenant = TenantResolution.Resolve(currentUser, configuration);
            if (tenant.IsFailure)
            {
                return tenant.ToHttpResult(http);
            }

            var result = await dispatcher
                .QueryAsync<ListSecurityScanQueueQuery, IReadOnlyList<SecurityScanDto>>(
                    new ListSecurityScanQueueQuery(tenant.Value.TenantId),
                    cancellationToken)
                .ConfigureAwait(false);

            return result.ToHttpResult(http);
        }).WithName("ListSecurityScanQueue");

        group.MapGet("/profiles", async (
            HttpContext http,
            IQueryDispatcher dispatcher,
            CancellationToken cancellationToken) =>
        {
            var result = await dispatcher
                .QueryAsync<ListScanProfilesQuery, IReadOnlyList<ScanProfileDto>>(
                    new ListScanProfilesQuery(),
                    cancellationToken)
                .ConfigureAwait(false);

            return result.ToHttpResult(http);
        }).WithName("ListSecurityScanProfiles");

        group.MapGet("/{scanId:guid}", async (
            Guid scanId,
            HttpContext http,
            ICurrentUser currentUser,
            IConfiguration configuration,
            IQueryDispatcher dispatcher,
            CancellationToken cancellationToken) =>
        {
            var tenant = TenantResolution.Resolve(currentUser, configuration);
            if (tenant.IsFailure)
            {
                return tenant.ToHttpResult(http);
            }

            var result = await dispatcher
                .QueryAsync<GetSecurityScanByIdQuery, SecurityScanDto>(
                    new GetSecurityScanByIdQuery(tenant.Value.TenantId, scanId),
                    cancellationToken)
                .ConfigureAwait(false);

            return result.ToHttpResult(http);
        }).WithName("GetSecurityScanById");

        group.MapPost("/", async (
            CreateSecurityScanHttpRequest request,
            HttpContext http,
            ICurrentUser currentUser,
            ICorrelationContext correlation,
            IConfiguration configuration,
            ICommandDispatcher dispatcher,
            CancellationToken cancellationToken) =>
        {
            var tenant = TenantResolution.Resolve(currentUser, configuration);
            if (tenant.IsFailure)
            {
                return tenant.ToHttpResult(http);
            }

            var command = new CreateSecurityScanCommand(
                tenant.Value.TenantId,
                request.Name,
                request.Engine,
                request.Profile,
                request.ExecutionMode,
                request.IsolationMode,
                request.ReportLanguage,
                request.Domains ?? [],
                request.Targets ?? [],
                request.Authorization,
                tenant.Value.Actor,
                correlation.CorrelationId);

            var result = await dispatcher
                .SendAsync<CreateSecurityScanCommand, SecurityScanDto>(command, cancellationToken)
                .ConfigureAwait(false);

            return result.IsSuccess
                ? result.ToCreatedResult(http, $"/api/v1/security/scans/{result.Value.Id}")
                : result.ToHttpResult(http);
        }).WithName("CreateSecurityScan");

        group.MapPost("/reverify", async (
            TriggerReverifyHttpRequest request,
            HttpContext http,
            ICurrentUser currentUser,
            ICorrelationContext correlation,
            IConfiguration configuration,
            ICommandDispatcher dispatcher,
            CancellationToken cancellationToken) =>
        {
            var tenant = TenantResolution.Resolve(currentUser, configuration);
            if (tenant.IsFailure)
            {
                return tenant.ToHttpResult(http);
            }

            var command = new TriggerReverifyScanCommand(
                tenant.Value.TenantId,
                request.FindingId,
                request.BaselineScanId,
                request.TargetIdentifier,
                request.TargetType,
                request.Authorization,
                request.ReportLanguage,
                tenant.Value.Actor,
                correlation.CorrelationId);

            var result = await dispatcher
                .SendAsync<TriggerReverifyScanCommand, SecurityScanDto>(command, cancellationToken)
                .ConfigureAwait(false);

            return result.IsSuccess
                ? result.ToCreatedResult(http, $"/api/v1/security/scans/{result.Value.Id}")
                : result.ToHttpResult(http);
        }).WithName("TriggerReverifyScan");

        group.MapPost("/{scanId:guid}/cancel", async (
            Guid scanId,
            HttpContext http,
            ICurrentUser currentUser,
            IConfiguration configuration,
            ICommandDispatcher dispatcher,
            CancellationToken cancellationToken) =>
        {
            var tenant = TenantResolution.Resolve(currentUser, configuration);
            if (tenant.IsFailure)
            {
                return tenant.ToHttpResult(http);
            }

            var result = await dispatcher
                .SendAsync(new CancelSecurityScanCommand(tenant.Value.TenantId, scanId, tenant.Value.Actor), cancellationToken)
                .ConfigureAwait(false);

            return result.ToHttpResult(http);
        }).WithName("CancelSecurityScan");

        group.MapPost("/{scanId:guid}/result", async (
            Guid scanId,
            UpdateSecurityScanResultHttpRequest request,
            HttpContext http,
            ICurrentUser currentUser,
            IConfiguration configuration,
            ICommandDispatcher dispatcher,
            CancellationToken cancellationToken) =>
        {
            var tenant = TenantResolution.Resolve(currentUser, configuration);
            if (tenant.IsFailure)
            {
                return tenant.ToHttpResult(http);
            }

            var command = new UpdateSecurityScanResultCommand(
                tenant.Value.TenantId,
                scanId,
                request.Status,
                request.Progress,
                request.Phase,
                request.Critical,
                request.High,
                request.Medium,
                request.Low,
                request.Info,
                request.RequestsSent,
                request.DurationMs,
                request.CoverageSummary,
                request.FailureReason);

            var result = await dispatcher
                .SendAsync<UpdateSecurityScanResultCommand, SecurityScanDto>(command, cancellationToken)
                .ConfigureAwait(false);

            return result.ToHttpResult(http);
        }).WithName("UpdateSecurityScanResult");

        return api;
    }
}
