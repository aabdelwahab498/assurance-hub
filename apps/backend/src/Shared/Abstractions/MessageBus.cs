namespace Asap.Shared.Abstractions;

/// <summary>Transport-neutral message wrapper. The payload stays serialized so no layer leaks a broker type.</summary>
public sealed record MessageEnvelope(
    string MessageId,
    string MessageType,
    string Payload,
    DateTimeOffset OccurredAt,
    Guid? CorrelationId = null,
    int Attempt = 1,
    IReadOnlyDictionary<string, string>? Headers = null);

/// <summary>What the consumer decided about a delivered message.</summary>
public enum MessageOutcome
{
    Acknowledged = 0,
    Retry = 1,
    DeadLetter = 2,
}

/// <summary>Publish-side routing options. Defaults resolve to the platform exchange.</summary>
public sealed record PublishOptions(string? Topic = null, Guid? CorrelationId = null, bool Persistent = true);

/// <summary>Consumer-side options. One subscription binds one queue to one topic.</summary>
public sealed record SubscriptionOptions(string Queue, string Topic, ushort PrefetchCount = 16);

/// <summary>Bounded exponential backoff policy for redelivery. Pure value type — no timer, no broker.</summary>
public sealed record RetryPolicy(int MaxAttempts = 5, TimeSpan? InitialDelay = null, double BackoffFactor = 2.0, TimeSpan? MaxDelay = null)
{
    public static RetryPolicy Default { get; } = new();

    public TimeSpan DelayForAttempt(int attempt)
    {
        var initial = InitialDelay ?? TimeSpan.FromSeconds(1);
        var max = MaxDelay ?? TimeSpan.FromMinutes(5);
        var exponent = Math.Max(0, attempt - 1);
        var milliseconds = initial.TotalMilliseconds * Math.Pow(BackoffFactor, exponent);
        return TimeSpan.FromMilliseconds(Math.Min(milliseconds, max.TotalMilliseconds));
    }

    public bool ShouldRetry(int attempt) => attempt < MaxAttempts;
}

/// <summary>Publisher port.</summary>
public interface IMessagePublisher
{
    Task PublishAsync<TMessage>(TMessage message, PublishOptions? options = null, CancellationToken cancellationToken = default)
        where TMessage : class;
}

/// <summary>Consumer port. The handler returns the outcome; the transport applies retry or dead-lettering.</summary>
public interface IMessageConsumer
{
    Task SubscribeAsync(
        SubscriptionOptions options,
        Func<MessageEnvelope, CancellationToken, Task<MessageOutcome>> handler,
        CancellationToken cancellationToken = default);
}

/// <summary>
/// Asynchronous messaging port. RabbitMQ is the initial transport; an in-memory transport backs
/// development and tests. No business event is declared in this volume.
/// </summary>
public interface IMessageBus : IMessagePublisher, IMessageConsumer
{
    Task RetryAsync(MessageEnvelope envelope, CancellationToken cancellationToken = default);

    Task DeadLetterAsync(MessageEnvelope envelope, string reason, CancellationToken cancellationToken = default);
}
