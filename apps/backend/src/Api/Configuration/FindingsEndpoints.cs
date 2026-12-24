using Asap.Api.Http;
using Asap.Application.Abstractions;
using Asap.Modules.Findings.Application.Commands;
using Asap.Modules.Findings.Application.Queries;
using Asap.Modules.Findings.Contracts;
using Asap.Shared.Abstractions;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Routing;
using Microsoft.Extensions.Configuration;

namespace Asap.Api.Configuration;

public sealed record IngestFindingsHttpRequest(Guid ScanId, IReadOnlyList<IngestFindingInput> Items);

public sealed record UpdateFindingStatusHttpRequest(string Status);

public sealed record RecordFindingVerificationHttpRequest(
    Guid? BaselineScanId,
    Guid ReverifyScanId,
    string Outcome,
    string BeforeSummary,
    string AfterSummary);

public static class FindingsEndpoints
{
    public static RouteGroupBuilder MapFindingsEndpoints(this RouteGroupBuilder api)
    {
        var group = api.MapGroup("/findings").WithTags("Findings");

        group.MapGet("/", async (
            Guid? scanId,
            string? severity,
            string? status,
            string? domain,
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
                .QueryAsync<ListFindingsQuery, PaginatedFindingsDto>(
                    new ListFindingsQuery(tenant.Value.TenantId, scanId, severity, status, domain, search, page ?? 1, pageSize ?? 25),
                    cancellationToken)
                .ConfigureAwait(false);

            return result.ToHttpResult(http);
        }).WithName("ListFindings");

        group.MapGet("/facets", async (
            Guid? scanId,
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
                .QueryAsync<GetFindingFacetsQuery, FindingFacetsDto>(
                    new GetFindingFacetsQuery(tenant.Value.TenantId, scanId),
                    cancellationToken)
                .ConfigureAwait(false);

            return result.ToHttpResult(http);
        }).WithName("GetFindingFacets");

        group.MapGet("/{findingId:guid}", async (
            Guid findingId,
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
                .QueryAsync<GetFindingByIdQuery, FindingDto>(
                    new GetFindingByIdQuery(tenant.Value.TenantId, findingId),
                    cancellationToken)
                .ConfigureAwait(false);

            return result.ToHttpResult(http);
        }).WithName("GetFindingById");

        group.MapGet("/{findingId:guid}/timeline", async (
            Guid findingId,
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
                .QueryAsync<ListFindingTimelineQuery, IReadOnlyList<FindingTimelineDto>>(
                    new ListFindingTimelineQuery(tenant.Value.TenantId, findingId),
                    cancellationToken)
                .ConfigureAwait(false);

            return result.ToHttpResult(http);
        }).WithName("ListFindingTimeline");

        group.MapGet("/{findingId:guid}/verifications", async (
            Guid findingId,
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
                .QueryAsync<ListFindingVerificationsQuery, IReadOnlyList<FindingVerificationDto>>(
                    new ListFindingVerificationsQuery(tenant.Value.TenantId, findingId),
                    cancellationToken)
                .ConfigureAwait(false);

            return result.ToHttpResult(http);
        }).WithName("ListFindingVerifications");

        group.MapPost("/ingest", async (
            IngestFindingsHttpRequest request,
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
                .SendAsync<IngestFindingsCommand, IngestFindingsBatchResultDto>(
                    new IngestFindingsCommand(tenant.Value.TenantId, request.ScanId, request.Items ?? []),
                    cancellationToken)
                .ConfigureAwait(false);

            return result.ToHttpResult(http);
        }).WithName("IngestFindings");

        group.MapPatch("/{findingId:guid}/status", async (
            Guid findingId,
            UpdateFindingStatusHttpRequest request,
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
                .SendAsync<UpdateFindingStatusCommand, FindingDto>(
                    new UpdateFindingStatusCommand(tenant.Value.TenantId, findingId, request.Status, tenant.Value.Actor),
                    cancellationToken)
                .ConfigureAwait(false);

            return result.ToHttpResult(http);
        }).WithName("UpdateFindingStatus");

        group.MapPost("/{findingId:guid}/verifications", async (
            Guid findingId,
            RecordFindingVerificationHttpRequest request,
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
                .SendAsync<RecordFindingVerificationCommand, FindingVerificationDto>(
                    new RecordFindingVerificationCommand(
                        tenant.Value.TenantId,
                        findingId,
                        request.BaselineScanId,
                        request.ReverifyScanId,
                        request.Outcome,
                        request.BeforeSummary,
                        request.AfterSummary,
                        tenant.Value.Actor),
                    cancellationToken)
                .ConfigureAwait(false);

            return result.ToHttpResult(http);
        }).WithName("RecordFindingVerification");

        return api;
    }
}
