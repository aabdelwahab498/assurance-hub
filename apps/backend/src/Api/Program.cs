using Asap.Api.Configuration;
using Asap.Application;
using Asap.Infrastructure;

var builder = WebApplication.CreateBuilder(args);

builder.Host.UseAsapLogging();

builder.Services
    .AddApplication()
    .AddInfrastructure(builder.Configuration)
    .AddApiFoundation(builder.Configuration);

var app = builder.Build();

app.UseAsapPipeline();
app.MapPlatformEndpoints();

// Module endpoints will be attached to this versioned group from Volume 3 onward.
_ = app.MapApiVersion(ApiVersions.Current);

await app.RunAsync();

/// <summary>Exposed so integration tests can boot the real host through WebApplicationFactory.</summary>
public partial class Program;
