namespace Asap.Infrastructure.Messaging;

/// <summary>Which transport backs <see cref="Asap.Shared.Abstractions.IMessageBus"/>.</summary>
public enum MessageTransport
{
    /// <summary>Development / test transport. In-process, no broker required.</summary>
    InMemory = 0,
    RabbitMq = 1,
}

/// <summary>Non-secret broker settings bound from <c>Asap:Messaging</c>. Credentials come from the environment.</summary>
public sealed class MessagingOptions
{
    public const string SectionName = "Asap:Messaging";

    public MessageTransport Transport { get; init; } = MessageTransport.InMemory;

    /// <summary>AMQP URI, e.g. <c>amqp://user:pass@rabbitmq:5672/</c>. Injected, never committed.</summary>
    public string ConnectionString { get; init; } = string.Empty;

    public string Exchange { get; init; } = "asap.events";

    public string ExchangeType { get; init; } = "topic";

    public string DeadLetterExchange { get; init; } = "asap.events.dlx";

    public string RetryExchange { get; init; } = "asap.events.retry";

    public ushort PrefetchCount { get; init; } = 16;

    public int MaxAttempts { get; init; } = 5;

    public int InitialRetryDelaySeconds { get; init; } = 1;

    public double BackoffFactor { get; init; } = 2.0;

    public int MaxRetryDelaySeconds { get; init; } = 300;

    public string ClientName { get; init; } = "asap-api";
}
