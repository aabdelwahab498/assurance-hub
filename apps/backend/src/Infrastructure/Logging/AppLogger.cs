using Asap.Shared.Abstractions;
using Microsoft.Extensions.Logging;

namespace Asap.Infrastructure.Logging;

/// <summary>Adapts <see cref="ILogger{T}"/> to the provider-agnostic <see cref="IAppLogger{T}"/> port.</summary>
internal sealed class AppLogger<TCategory>(ILogger<TCategory> logger) : IAppLogger<TCategory>
{
#pragma warning disable CA2254 // message templates are supplied by the caller by design
    public void Debug(string message, params object?[] args) => logger.LogDebug(message, args);

    public void Information(string message, params object?[] args) => logger.LogInformation(message, args);

    public void Warning(string message, params object?[] args) => logger.LogWarning(message, args);

    public void Error(Exception? exception, string message, params object?[] args) =>
        logger.LogError(exception, message, args);
#pragma warning restore CA2254
}
