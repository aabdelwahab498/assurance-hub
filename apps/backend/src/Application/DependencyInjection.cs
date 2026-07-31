using Asap.Application.Abstractions;
using Asap.Application.Behaviors;
using Asap.Application.Dispatching;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace Asap.Application;

/// <summary>
/// Composition root for the Application layer. Registers the CQRS runtime and the cross-cutting
/// behaviour pipeline. No command, query, handler or validator exists yet — modules register their
/// own in later volumes via <see cref="AddApplication"/>'s open-generic behaviour registrations.
/// </summary>
public static class DependencyInjection
{
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        services.TryAddScoped<Dispatcher>();
        services.TryAddScoped<ICommandDispatcher>(sp => sp.GetRequiredService<Dispatcher>());
        services.TryAddScoped<IQueryDispatcher>(sp => sp.GetRequiredService<Dispatcher>());

        // Order matters: logging wraps validation, validation wraps the handler.
        services.AddScoped(typeof(IPipelineBehavior<,>), typeof(LoggingBehavior<,>));
        services.AddScoped(typeof(IPipelineBehavior<,>), typeof(ValidationBehavior<,>));

        return services;
    }
}
