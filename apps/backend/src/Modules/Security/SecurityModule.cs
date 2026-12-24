using Asap.Application.Abstractions;
using Asap.Modules.Security.Application;
using Asap.Modules.Security.Application.Commands;
using Asap.Modules.Security.Application.Queries;
using Asap.Modules.Security.Contracts;
using Asap.Modules.Security.Infrastructure.Persistence;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace Asap.Modules.Security;

public static class SecurityModule
{
    public const string Name = "Security";

    public static IServiceCollection AddSecurityModule(this IServiceCollection services, IConfiguration configuration)
    {
        var databaseEnabled = configuration.GetValue<bool>("Asap:Database:Enabled");

        services.AddSingleton<IPersistenceModelSource, SecurityModelSource>();

        if (databaseEnabled)
        {
            services.AddScoped<ISecurityScanStore, EfSecurityScanStore>();
        }
        else
        {
            services.AddSingleton<ISecurityScanStore, InMemorySecurityScanStore>();
        }

        services.AddScoped<ICommandHandler<CreateSecurityScanCommand, SecurityScanDto>, CreateSecurityScanHandler>();
        services.AddScoped<ICommandHandler<TriggerReverifyScanCommand, SecurityScanDto>, TriggerReverifyScanHandler>();
        services.AddScoped<ICommandHandler<CancelSecurityScanCommand>, CancelSecurityScanHandler>();
        services.AddScoped<ICommandHandler<UpdateSecurityScanResultCommand, SecurityScanDto>, UpdateSecurityScanResultHandler>();

        services.AddScoped<IQueryHandler<ListSecurityScansQuery, PaginatedDto<SecurityScanDto>>, ListSecurityScansHandler>();
        services.AddScoped<IQueryHandler<GetSecurityScanByIdQuery, SecurityScanDto>, GetSecurityScanByIdHandler>();
        services.AddScoped<IQueryHandler<ListSecurityScanQueueQuery, IReadOnlyList<SecurityScanDto>>, ListSecurityScanQueueHandler>();
        services.AddScoped<IQueryHandler<ListScanProfilesQuery, IReadOnlyList<ScanProfileDto>>, ListScanProfilesHandler>();

        return services;
    }
}
