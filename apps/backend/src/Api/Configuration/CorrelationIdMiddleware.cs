using Asap.Shared.Abstractions;
using Microsoft.AspNetCore.Http;

namespace Asap.Api.Configuration;

/// <summary>Reads or mints the correlation id and echoes it back on every response.</summary>
public sealed class CorrelationIdMiddleware(RequestDelegate next)
{
    public const string HeaderName = "x-correlation-id";

    public Task InvokeAsync(HttpContext context)
    {
        var correlationId = context.Request.Headers.TryGetValue(HeaderName, out var value)
            && Guid.TryParse(value.ToString(), out var parsed)
                ? parsed
                : Guid.NewGuid();

        context.Items[HeaderName] = correlationId;
        context.Response.Headers[HeaderName] = correlationId.ToString();
        return next(context);
    }
}

/// <summary>HttpContext-backed implementation of the ambient correlation scope.</summary>
public sealed class HttpCorrelationContext(IHttpContextAccessor accessor) : ICorrelationContext
{
    public Guid CorrelationId =>
        accessor.HttpContext?.Items[CorrelationIdMiddleware.HeaderName] is Guid id ? id : Guid.Empty;

    public Guid? CausationId => null;

    public string? TraceId => accessor.HttpContext?.TraceIdentifier;
}
