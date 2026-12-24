using System.Text;
using Asap.Api.Http;
using Asap.Application.Abstractions;
using Asap.Modules.Reports.Application.Commands;
using Asap.Modules.Reports.Application.Queries;
using Asap.Modules.Reports.Contracts;
using Asap.Shared.Abstractions;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Routing;
using Microsoft.Extensions.Configuration;

namespace Asap.Api.Configuration;

public sealed record GenerateSecurityReportHttpRequest(
    string Kind,
    string Format,
    string? Language,
    Guid? ScanId,
    string? Title);

public static class ReportsEndpoints
{
    public static RouteGroupBuilder MapReportsEndpoints(this RouteGroupBuilder api)
    {
        var group = api.MapGroup("/reports").WithTags("Reports");

        group.MapGet("/", async (
            string? kind,
            string? format,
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
                .QueryAsync<ListReportsQuery, PaginatedReportsDto>(
                    new ListReportsQuery(tenant.Value.TenantId, kind, format, search, page ?? 1, pageSize ?? 10),
                    cancellationToken)
                .ConfigureAwait(false);

            return result.ToHttpResult(http);
        }).WithName("ListSecurityReports");

        group.MapPost("/generate", async (
            GenerateSecurityReportHttpRequest request,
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
                .SendAsync<GenerateSecurityReportCommand, SecurityReportDto>(
                    new GenerateSecurityReportCommand(
                        tenant.Value.TenantId,
                        request.Kind,
                        request.Format,
                        request.Language,
                        request.ScanId,
                        request.Title,
                        tenant.Value.Actor),
                    cancellationToken)
                .ConfigureAwait(false);

            return result.IsSuccess
                ? result.ToCreatedResult(http, $"/api/v1/reports/{result.Value.Id}")
                : result.ToHttpResult(http);
        }).WithName("GenerateSecurityReport");

        group.MapGet("/{reportId:guid}", async (
            Guid reportId,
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
                .QueryAsync<GetReportByIdQuery, SecurityReportDto>(
                    new GetReportByIdQuery(tenant.Value.TenantId, reportId),
                    cancellationToken)
                .ConfigureAwait(false);

            return result.ToHttpResult(http);
        }).WithName("GetSecurityReportById");

        group.MapGet("/{reportId:guid}/download", async (
            Guid reportId,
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
                .QueryAsync<DownloadReportQuery, DownloadedReportDto>(
                    new DownloadReportQuery(tenant.Value.TenantId, reportId),
                    cancellationToken)
                .ConfigureAwait(false);

            if (result.IsFailure)
            {
                return result.ToHttpResult(http);
            }

            var bytes = Encoding.UTF8.GetBytes(result.Value.ContentBody);
            return Results.File(bytes, result.Value.ContentType, result.Value.FileName);
        }).WithName("DownloadSecurityReport");

        return api;
    }
}
