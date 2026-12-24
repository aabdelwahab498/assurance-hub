using Asap.Api.Configuration;
using Asap.Application;
using Asap.Infrastructure;
using Asap.Infrastructure.Observability;
using Asap.Modules.Findings;
using Asap.Modules.Identity;
using Asap.Modules.Reports;
using Asap.Modules.Security;

var builder = WebApplication.CreateBuilder(args);

builder.Host.UseAsapLogging();
builder.Logging.AddPlatformOpenTelemetryLogging(builder.Configuration);

builder.Services
    .AddApplication()
    .AddInfrastructure(builder.Configuration)
    .AddIdentityModule(builder.Configuration)
    .AddSecurityModule(builder.Configuration)
    .AddFindingsModule(builder.Configuration)
    .AddReportsModule(builder.Configuration)
    .AddApiFoundation(builder.Configuration);

var app = builder.Build();

app.UseAsapPipeline();
app.MapPlatformEndpoints();

// Every module attaches its endpoints to the versioned group.
app.MapApiVersion(ApiVersions.Current)
    .MapIdentityEndpoints()
    .MapSecurityEndpoints()
    .MapFindingsEndpoints()
    .MapReportsEndpoints();

await app.RunAsync();

/// <summary>Exposed so integration tests can boot the real host through WebApplicationFactory.</summary>
public partial class Program;
