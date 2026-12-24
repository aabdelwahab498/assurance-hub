using Asap.Application.Abstractions;
using Asap.Modules.Findings.Application;
using Asap.Modules.Findings.Application.Commands;
using Asap.Modules.Findings.Application.Queries;
using Asap.Modules.Findings.Contracts;
using Asap.Modules.Findings.Infrastructure.Persistence;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace Asap.Modules.Findings;

public static class FindingsModule
{
    public const string Name = "Findings";

    public static IServiceCollection AddFindingsModule(this IServiceCollection services, IConfiguration configuration)
    {
        var databaseEnabled = configuration.GetValue<bool>("Asap:Database:Enabled");

        services.AddSingleton<IPersistenceModelSource, FindingsModelSource>();

        if (databaseEnabled)
        {
            services.AddScoped<IFindingStore, EfFindingStore>();
        }
        else
        {
            services.AddSingleton<IFindingStore, InMemoryFindingStore>();
        }

        services.AddScoped<ICommandHandler<IngestFindingsCommand, IngestFindingsBatchResultDto>, IngestFindingsHandler>();
        services.AddScoped<ICommandHandler<UpdateFindingStatusCommand, FindingDto>, UpdateFindingStatusHandler>();
        services.AddScoped<ICommandHandler<RecordFindingVerificationCommand, FindingVerificationDto>, RecordFindingVerificationHandler>();

        services.AddScoped<IQueryHandler<ListFindingsQuery, PaginatedFindingsDto>, ListFindingsHandler>();
        services.AddScoped<IQueryHandler<GetFindingByIdQuery, FindingDto>, GetFindingByIdHandler>();
        services.AddScoped<IQueryHandler<GetFindingFacetsQuery, FindingFacetsDto>, GetFindingFacetsHandler>();
        services.AddScoped<IQueryHandler<ListFindingVerificationsQuery, IReadOnlyList<FindingVerificationDto>>, ListFindingVerificationsHandler>();
        services.AddScoped<IQueryHandler<ListFindingTimelineQuery, IReadOnlyList<FindingTimelineDto>>, ListFindingTimelineHandler>();

        return services;
    }
}
