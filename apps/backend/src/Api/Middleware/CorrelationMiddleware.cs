using Asap.Shared.Abstractions;
using Microsoft.AspNetCore.Http;

namespace Asap.Api.Middleware;

/// <summary>
/// First middleware in the pipeline. Accepts an inbound correlation id, mints one when absent,
/// links it to the ambient <see cref="System.Diagnostics.Activity"/> and echoes it on the response.
/// </summary>
public sealed class CorrelationMiddleware(RequestDelegate next)
{
    public const string HeaderName = "x-correlation-id";
    public const string CausationHeaderName = "x-causation-id";
    internal const string ItemKey = "asap.correlation";
    internal const string CausationItemKey = "asap.causation";

    public Task InvokeAsync(HttpContext context)
    {
        var correlationId = Parse(context.Request.Headers[HeaderName]) ?? Guid.NewGuid();
        var causationId = Parse(context.Request.Headers[CausationHeaderName]);

        context.Items[ItemKey] = correlationId;
        context.Items[CausationItemKey] = causationId;
        context.Response.Headers[HeaderName] = correlationId.ToString();

        System.Diagnostics.Activity.Current?.SetTag("asap.correlation_id", correlationId);

        return next(context);
    }

    private static Guid? Parse(string? value) => Guid.TryParse(value, out var parsed) ? parsed : null;
}

/// <summary>HttpContext-backed implementation of the ambient correlation scope.</summary>
internal sealed class HttpCorrelationContext(IHttpContextAccessor accessor) : ICorrelationContext
{
    public Guid CorrelationId =>
        accessor.HttpContext?.Items[CorrelationMiddleware.ItemKey] is Guid id ? id : Guid.Empty;

    public Guid? CausationId =>
        accessor.HttpContext?.Items[CorrelationMiddleware.CausationItemKey] as Guid?;

    public string? TraceId =>
        System.Diagnostics.Activity.Current?.TraceId.ToString() ?? accessor.HttpContext?.TraceIdentifier;
}
