using System.Collections.Concurrent;
using Asap.Shared.Abstractions;
using Microsoft.Extensions.Options;

namespace Asap.Infrastructure.Messaging;

/// <summary>
/// In-process transport used for development, tests and any environment without a broker.
/// It honours the same envelope, retry and dead-letter semantics as the RabbitMQ adapter so switching
/// transports never changes consumer code.
/// </summary>
internal sealed class InMemoryMessageBus(
    IPayloadSerializer serializer,
    IClock clock,
    IAppLogger<InMemoryMessageBus> logger,
    IOptions<MessagingOptions> options) : IMessageBus
{
    private readonly MessagingOptions _options = options.Value;
    private readonly ConcurrentDictionary<string, Func<MessageEnvelope, CancellationToken, Task<MessageOutcome>>> _handlers = new();
    private readonly ConcurrentQueue<MessageEnvelope> _deadLetters = new();

    private RetryPolicy Policy => new(
        _options.MaxAttempts,
        TimeSpan.FromSeconds(_options.InitialRetryDelaySeconds),
        _options.BackoffFactor,
        TimeSpan.FromSeconds(_options.MaxRetryDelaySeconds));

    /// <summary>Exposed for diagnostics and tests only.</summary>
    public IReadOnlyCollection<MessageEnvelope> DeadLetters => [.. _deadLetters];

    public async Task PublishAsync<TMessage>(TMessage message, PublishOptions? options = null, CancellationToken cancellationToken = default)
        where TMessage : class
    {
        var topic = options?.Topic ?? typeof(TMessage).Name;
        var envelope = new MessageEnvelope(
            Guid.NewGuid().ToString("n"),
            topic,
            serializer.Serialize(message),
            clock.UtcNow,
            options?.CorrelationId);

        await DispatchAsync(topic, envelope, cancellationToken).ConfigureAwait(false);
    }

    public Task SubscribeAsync(
        SubscriptionOptions options,
        Func<MessageEnvelope, CancellationToken, Task<MessageOutcome>> handler,
        CancellationToken cancellationToken = default)
    {
        cancellationToken.ThrowIfCancellationRequested();
        _handlers[options.Topic] = handler;
        logger.Information("In-memory subscription registered for topic {Topic} on queue {Queue}", options.Topic, options.Queue);
        return Task.CompletedTask;
    }

    public Task RetryAsync(MessageEnvelope envelope, CancellationToken cancellationToken = default)
    {
        if (!Policy.ShouldRetry(envelope.Attempt))
        {
            return DeadLetterAsync(envelope, "retry attempts exhausted", cancellationToken);
        }

        var next = envelope with { Attempt = envelope.Attempt + 1 };
        return DispatchAsync(next.MessageType, next, cancellationToken);
    }

    public Task DeadLetterAsync(MessageEnvelope envelope, string reason, CancellationToken cancellationToken = default)
    {
        cancellationToken.ThrowIfCancellationRequested();
        _deadLetters.Enqueue(envelope);
        logger.Warning("Message {MessageId} dead-lettered: {Reason}", envelope.MessageId, reason);
        return Task.CompletedTask;
    }

    private async Task DispatchAsync(string topic, MessageEnvelope envelope, CancellationToken cancellationToken)
    {
        if (!_handlers.TryGetValue(topic, out var handler))
        {
            return;
        }

        try
        {
            var outcome = await handler(envelope, cancellationToken).ConfigureAwait(false);
            switch (outcome)
            {
                case MessageOutcome.Retry:
                    await RetryAsync(envelope, cancellationToken).ConfigureAwait(false);
                    break;
                case MessageOutcome.DeadLetter:
                    await DeadLetterAsync(envelope, "handler requested dead-letter", cancellationToken).ConfigureAwait(false);
                    break;
                case MessageOutcome.Acknowledged:
                default:
                    break;
            }
        }
        catch (Exception exception)
        {
            logger.Error(exception, "In-memory handler failed for {MessageType}", envelope.MessageType);
            await RetryAsync(envelope, cancellationToken).ConfigureAwait(false);
        }
    }
}
