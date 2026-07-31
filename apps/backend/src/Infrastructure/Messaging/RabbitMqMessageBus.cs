using System.Text;
using Asap.Shared.Abstractions;
using Microsoft.Extensions.Options;
using RabbitMQ.Client;
using RabbitMQ.Client.Events;

namespace Asap.Infrastructure.Messaging;

/// <summary>Owns the single AMQP connection. Connects lazily so the API boots without the broker.</summary>
internal sealed class RabbitMqConnectionProvider(IOptions<MessagingOptions> options) : IAsyncDisposable
{
    private readonly MessagingOptions _options = options.Value;
    private readonly SemaphoreSlim _gate = new(1, 1);
    private IConnection? _connection;

    public bool IsConfigured => !string.IsNullOrWhiteSpace(_options.ConnectionString);

    public async Task<IConnection> GetAsync(CancellationToken cancellationToken = default)
    {
        if (_connection is { IsOpen: true })
        {
            return _connection;
        }

        await _gate.WaitAsync(cancellationToken).ConfigureAwait(false);
        try
        {
            if (_connection is null || !_connection.IsOpen)
            {
                var factory = new ConnectionFactory
                {
                    Uri = new Uri(_options.ConnectionString),
                    ClientProvidedName = _options.ClientName,
                    AutomaticRecoveryEnabled = true,
                };

                _connection = await factory.CreateConnectionAsync(cancellationToken).ConfigureAwait(false);
            }

            return _connection;
        }
        finally
        {
            _gate.Release();
        }
    }

    public async ValueTask DisposeAsync()
    {
        if (_connection is not null)
        {
            await _connection.DisposeAsync().ConfigureAwait(false);
        }

        _gate.Dispose();
    }
}

/// <summary>
/// RabbitMQ transport. Declares the platform topic exchange plus the retry and dead-letter exchanges.
/// It carries no business topic: routing keys are supplied by the caller from Volume 3 onward.
/// </summary>
internal sealed class RabbitMqMessageBus(
    RabbitMqConnectionProvider connections,
    IPayloadSerializer serializer,
    IClock clock,
    IAppLogger<RabbitMqMessageBus> logger,
    IOptions<MessagingOptions> options) : IMessageBus, IAsyncDisposable
{
    private readonly MessagingOptions _options = options.Value;
    private readonly List<IChannel> _consumerChannels = [];
    private IChannel? _publishChannel;

    private RetryPolicy Policy => new(
        _options.MaxAttempts,
        TimeSpan.FromSeconds(_options.InitialRetryDelaySeconds),
        _options.BackoffFactor,
        TimeSpan.FromSeconds(_options.MaxRetryDelaySeconds));

    private async Task<IChannel> PublishChannelAsync(CancellationToken cancellationToken)
    {
        if (_publishChannel is { IsOpen: true })
        {
            return _publishChannel;
        }

        var connection = await connections.GetAsync(cancellationToken).ConfigureAwait(false);
        _publishChannel = await connection.CreateChannelAsync(cancellationToken: cancellationToken).ConfigureAwait(false);
        await DeclareTopologyAsync(_publishChannel, cancellationToken).ConfigureAwait(false);
        return _publishChannel;
    }

    private async Task DeclareTopologyAsync(IChannel channel, CancellationToken cancellationToken)
    {
        await channel.ExchangeDeclareAsync(_options.Exchange, _options.ExchangeType, durable: true, autoDelete: false,
            cancellationToken: cancellationToken).ConfigureAwait(false);
        await channel.ExchangeDeclareAsync(_options.RetryExchange, "topic", durable: true, autoDelete: false,
            cancellationToken: cancellationToken).ConfigureAwait(false);
        await channel.ExchangeDeclareAsync(_options.DeadLetterExchange, "topic", durable: true, autoDelete: false,
            cancellationToken: cancellationToken).ConfigureAwait(false);
    }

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

        await PublishEnvelopeAsync(_options.Exchange, topic, envelope, options?.Persistent ?? true, cancellationToken)
            .ConfigureAwait(false);
    }

    private async Task PublishEnvelopeAsync(
        string exchange,
        string routingKey,
        MessageEnvelope envelope,
        bool persistent,
        CancellationToken cancellationToken)
    {
        var channel = await PublishChannelAsync(cancellationToken).ConfigureAwait(false);
        var properties = new BasicProperties
        {
            MessageId = envelope.MessageId,
            Type = envelope.MessageType,
            ContentType = "application/json",
            Persistent = persistent,
            CorrelationId = envelope.CorrelationId?.ToString(),
            Timestamp = new AmqpTimestamp(envelope.OccurredAt.ToUnixTimeSeconds()),
            Headers = new Dictionary<string, object?> { ["x-attempt"] = envelope.Attempt },
        };

        await channel.BasicPublishAsync(
            exchange,
            routingKey,
            mandatory: false,
            basicProperties: properties,
            body: Encoding.UTF8.GetBytes(envelope.Payload),
            cancellationToken: cancellationToken).ConfigureAwait(false);
    }

    public async Task SubscribeAsync(
        SubscriptionOptions options,
        Func<MessageEnvelope, CancellationToken, Task<MessageOutcome>> handler,
        CancellationToken cancellationToken = default)
    {
        var connection = await connections.GetAsync(cancellationToken).ConfigureAwait(false);
        var channel = await connection.CreateChannelAsync(cancellationToken: cancellationToken).ConfigureAwait(false);
        _consumerChannels.Add(channel);

        await DeclareTopologyAsync(channel, cancellationToken).ConfigureAwait(false);
        await channel.BasicQosAsync(0, options.PrefetchCount, global: false, cancellationToken).ConfigureAwait(false);

        await channel.QueueDeclareAsync(
            options.Queue,
            durable: true,
            exclusive: false,
            autoDelete: false,
            arguments: new Dictionary<string, object?>
            {
                ["x-dead-letter-exchange"] = _options.DeadLetterExchange,
                ["x-dead-letter-routing-key"] = options.Topic,
            },
            cancellationToken: cancellationToken).ConfigureAwait(false);

        await channel.QueueBindAsync(options.Queue, _options.Exchange, options.Topic, cancellationToken: cancellationToken)
            .ConfigureAwait(false);

        var consumer = new AsyncEventingBasicConsumer(channel);
        consumer.ReceivedAsync += async (_, args) =>
        {
            var envelope = ToEnvelope(args);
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

                await channel.BasicAckAsync(args.DeliveryTag, multiple: false, cancellationToken).ConfigureAwait(false);
            }
            catch (Exception exception)
            {
                logger.Error(exception, "Consumer failed for {MessageType}", envelope.MessageType);
                await RetryAsync(envelope, cancellationToken).ConfigureAwait(false);
                await channel.BasicNackAsync(args.DeliveryTag, multiple: false, requeue: false, cancellationToken)
                    .ConfigureAwait(false);
            }
        };

        await channel.BasicConsumeAsync(options.Queue, autoAck: false, consumer, cancellationToken).ConfigureAwait(false);
        logger.Information("Subscribed queue {Queue} to topic {Topic}", options.Queue, options.Topic);
    }

    public async Task RetryAsync(MessageEnvelope envelope, CancellationToken cancellationToken = default)
    {
        if (!Policy.ShouldRetry(envelope.Attempt))
        {
            await DeadLetterAsync(envelope, "retry attempts exhausted", cancellationToken).ConfigureAwait(false);
            return;
        }

        var next = envelope with { Attempt = envelope.Attempt + 1 };
        logger.Warning(
            "Retrying {MessageId} (attempt {Attempt}) after {Delay}",
            next.MessageId,
            next.Attempt,
            Policy.DelayForAttempt(next.Attempt));

        await PublishEnvelopeAsync(_options.RetryExchange, next.MessageType, next, persistent: true, cancellationToken)
            .ConfigureAwait(false);
    }

    public async Task DeadLetterAsync(MessageEnvelope envelope, string reason, CancellationToken cancellationToken = default)
    {
        logger.Warning("Dead-lettering {MessageId}: {Reason}", envelope.MessageId, reason);
        await PublishEnvelopeAsync(_options.DeadLetterExchange, envelope.MessageType, envelope, persistent: true, cancellationToken)
            .ConfigureAwait(false);
    }

    private MessageEnvelope ToEnvelope(BasicDeliverEventArgs args)
    {
        var attempt = 1;
        if (args.BasicProperties.Headers is { } headers
            && headers.TryGetValue("x-attempt", out var raw)
            && raw is int value)
        {
            attempt = value;
        }

        _ = Guid.TryParse(args.BasicProperties.CorrelationId, out var correlationId);

        return new MessageEnvelope(
            args.BasicProperties.MessageId ?? Guid.NewGuid().ToString("n"),
            args.BasicProperties.Type ?? args.RoutingKey,
            Encoding.UTF8.GetString(args.Body.Span),
            clock.UtcNow,
            correlationId == Guid.Empty ? null : correlationId,
            attempt);
    }

    public async ValueTask DisposeAsync()
    {
        foreach (var channel in _consumerChannels)
        {
            await channel.DisposeAsync().ConfigureAwait(false);
        }

        if (_publishChannel is not null)
        {
            await _publishChannel.DisposeAsync().ConfigureAwait(false);
        }
    }
}
