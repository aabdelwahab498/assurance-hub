using Microsoft.Extensions.DependencyInjection;

namespace Asap.Application;

/// <summary>Composition root for the Application layer. No business registrations in Volume 1.</summary>
public static class DependencyInjection
{
    public static IServiceCollection AddApplication(this IServiceCollection services) => services;
}
