using Asap.Application.Abstractions;
using Asap.Modules.Findings.Application;
using Asap.Modules.Reports.Contracts;
using Asap.Modules.Reports.Domain;
using Asap.Modules.Security.Application;
using Asap.Shared.Abstractions;
using Asap.Shared.Results;

namespace Asap.Modules.Reports.Application.Commands;

public sealed record GenerateSecurityReportCommand(
    Guid TenantId,
    string Kind,
    string Format,
    string? Language,
    Guid? ScanId,
    string? Title,
    string GeneratedBy) : ICommand<SecurityReportDto>;

internal sealed class GenerateSecurityReportHandler(
    IReportStore reports,
    ISecurityScanStore scans,
    IFindingStore findings,
    IUnitOfWork unitOfWork,
    IClock clock)
    : ICommandHandler<GenerateSecurityReportCommand, SecurityReportDto>
{
    public async Task<Result<SecurityReportDto>> HandleAsync(
        GenerateSecurityReportCommand command,
        CancellationToken cancellationToken = default)
    {
        if (!ReportContractMapper.TryParseFormat(command.Format, out var format))
        {
            return Error.Validation($"Unsupported report format '{command.Format}'.");
        }

        if (format == ReportFormat.Pdf)
        {
            return Error.Validation(
                "PDF export is scheduled for a subsequent phase. Use html (RTL), markdown, json, sarif, or csv.");
        }

        var language = ReportContractMapper.ParseLanguage(command.Language);
        var scan = command.ScanId.HasValue
            ? await scans.FindByIdAsync(command.TenantId, command.ScanId.Value, cancellationToken).ConfigureAwait(false)
            : null;

        if (command.ScanId.HasValue && scan is null)
        {
            return Error.NotFound($"Security scan '{command.ScanId}' was not found.");
        }

        var findingList = await findings
            .ListAllForTenantAsync(command.TenantId, command.ScanId, cancellationToken)
            .ConfigureAwait(false);

        var now = clock.UtcNow;
        var defaultTitle = language == Domain.ReportLanguage.Ar
            ? $"تقرير فحص الأمان VulnRevealer ({now:yyyy-MM-dd})"
            : $"VulnRevealer Security Report ({now:yyyy-MM-dd})";

        var title = string.IsNullOrWhiteSpace(command.Title) ? defaultTitle : command.Title.Trim();
        var body = VulnRevealerReportComposer.Compose(title, scan, findingList, format, language, now);
        var contentType = ReportContractMapper.ContentTypeFor(format);

        var created = SecurityReport.CreateReady(
            command.TenantId,
            command.ScanId,
            title,
            command.Kind,
            scan?.Engine ?? "vulnrevealer-deterministic",
            format,
            language,
            contentType,
            body,
            command.GeneratedBy,
            now);

        if (created.IsFailure)
        {
            return created.Error!;
        }

        await reports.AddAsync(created.Value, cancellationToken).ConfigureAwait(false);
        await unitOfWork.SaveChangesAsync(cancellationToken).ConfigureAwait(false);
        return created.Value.ToDto();
    }
}
