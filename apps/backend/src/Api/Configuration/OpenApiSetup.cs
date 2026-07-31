using Microsoft.AspNetCore.OpenApi;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.OpenApi.Models;

namespace Asap.Api.Configuration;

/// <summary>OpenAPI-first configuration: document metadata plus the bearer security scheme.</summary>
internal static class OpenApiSetup
{
    public static IServiceCollection AddPlatformOpenApi(this IServiceCollection services)
    {
        services.AddOpenApi(ApiVersions.Current, options =>
        {
            options.AddDocumentTransformer((document, _, _) =>
            {
                document.Info = new OpenApiInfo
                {
                    Title = "AI Software Assurance Platform API",
                    Version = ApiVersions.Current,
                    Description =
                        "Runtime foundation. Only platform probes are exposed; module endpoints "
                        + "are introduced from Volume 3 and follow packages/contracts.",
                };

                document.Components ??= new OpenApiComponents();
                document.Components.SecuritySchemes["bearer"] = new OpenApiSecurityScheme
                {
                    Type = SecuritySchemeType.Http,
                    Scheme = "bearer",
                    BearerFormat = "JWT",
                    Description = "JWT issued by the platform identity provider (Volume 3).",
                };

                return Task.CompletedTask;
            });
        });

        return services;
    }
}
