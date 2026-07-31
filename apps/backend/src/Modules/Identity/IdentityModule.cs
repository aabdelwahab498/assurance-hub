using Asap.Application.Abstractions;
using Asap.Modules.Identity.Application;
using Asap.Modules.Identity.Application.Commands;
using Asap.Modules.Identity.Application.Queries;
using Asap.Modules.Identity.Contracts;
using Asap.Modules.Identity.Infrastructure;
using Asap.Modules.Identity.Infrastructure.Persistence;
using Asap.Shared.Abstractions;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace Asap.Modules.Identity;

/// <summary>
/// Composition root for the Identity bounded context. The host calls this once; the module wires its
/// own handlers, stores and security adapters and exposes nothing else.
/// </summary>
public static class IdentityModule
{
    public const string Name = "Identity";

    public static IServiceCollection AddIdentityModule(this IServiceCollection services, IConfiguration configuration)
    {
        var options = configuration.GetSection(IdentityOptions.SectionName).Get<IdentityOptions>() ?? new IdentityOptions();
        services.Configure<IdentityOptions>(configuration.GetSection(IdentityOptions.SectionName));

        // Persistence contribution: the platform context discovers the module's EF configurations.
        services.AddSingleton<IPersistenceModelSource, IdentityModelSource>();

        services.AddScoped<IUserStore, EfUserStore>();
        services.AddScoped<ISessionStore, EfSessionStore>();

        services.AddSingleton<IPasswordHasher>(new Pbkdf2PasswordHasher(options.PasswordIterations));
        services.AddSingleton<ITokenService>(sp => new JwtTokenService(options, sp.GetRequiredService<IClock>()));

        services.AddScoped<ICommandHandler<CreateUserCommand, UserDto>, CreateUserHandler>();
        services.AddScoped<ICommandHandler<UpdateUserProfileCommand, UserDto>, UpdateUserProfileHandler>();
        services.AddScoped<ICommandHandler<LoginCommand, AuthenticationResultDto>, LoginHandler>();
        services.AddScoped<ICommandHandler<RefreshTokenCommand, AuthenticationResultDto>, RefreshTokenHandler>();
        services.AddScoped<ICommandHandler<LogoutCommand>, LogoutHandler>();
        services.AddScoped<ICommandHandler<RevokeSessionCommand>, RevokeSessionHandler>();

        services.AddScoped<IQueryHandler<GetUserByIdQuery, UserDto>, GetUserByIdHandler>();
        services.AddScoped<IQueryHandler<ListUserSessionsQuery, IReadOnlyList<SessionDto>>, ListUserSessionsHandler>();

        return services;
    }
}
