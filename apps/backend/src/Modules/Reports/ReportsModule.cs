using Asap.Application.Abstractions;
using Asap.Modules.Reports.Application;
using Asap.Modules.Reports.Application.Commands;
using Asap.Modules.Reports.Application.Queries;
using Asap.Modules.Reports.Contracts;
using Asap.Modules.Reports.Infrastructure.Persistence;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace Asap.Modules.Reports;

public static class ReportsModule
{
    public const string Name = "Reports";

    public static IServiceCollection AddReportsModule(this IServiceCollection services, IConfiguration configuration)
    {
        var databaseEnabled = configuration.GetValue<bool>("Asap:Database:Enabled");

        services.AddSingleton<IPersistenceModelSource, ReportsModelSource>();

        if (databaseEnabled)
        {
            services.AddScoped<IReportStore, EfReportStore>();
        }
        else
        {
            services.AddSingleton<IReportStore, InMemoryReportStore>();
        }

        services.AddScoped<ICommandHandler<GenerateSecurityReportCommand, SecurityReportDto>, GenerateSecurityReportHandler>();
        services.AddScoped<IQueryHandler<ListReportsQuery, PaginatedReportsDto>, ListReportsHandler>();
        services.AddScoped<IQueryHandler<GetReportByIdQuery, SecurityReportDto>, GetReportByIdHandler>();
        services.AddScoped<IQueryHandler<DownloadReportQuery, DownloadedReportDto>, DownloadReportHandler>();

        return services;
    }
}
