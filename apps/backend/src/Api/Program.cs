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

// Platform middleware pipeline only. No business endpoints exist in Volume 1.
app.UseAsapPipeline();
app.MapPlatformEndpoints();

await app.RunAsync();

/// <summary>Exposed for integration/architecture tests.</summary>
public partial class Program;
