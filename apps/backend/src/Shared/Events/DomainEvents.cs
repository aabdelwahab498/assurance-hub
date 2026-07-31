namespace Asap.Shared.Events;

/// <summary>Something that happened inside a single aggregate. In-process only.</summary>
public interface IDomainEvent
{
    Guid EventId { get; }
    DateTimeOffset OccurredAt { get; }
    string Name { get; }
    int Version { get; }
}

/// <summary>Cross-module / cross-service fact. Mirrors packages/contracts event catalog.</summary>
public interface IIntegrationEvent : IDomainEvent
{
    Guid TenantId { get; }
    Guid? CorrelationId { get; }
}

public interface IDomainEventHandler<in TEvent> where TEvent : IDomainEvent
{
    Task HandleAsync(TEvent domainEvent, CancellationToken cancellationToken = default);
}

/// <summary>Publish abstraction. Implementations (in-memory, broker) live in Infrastructure.</summary>
public interface IEventBus
{
    Task PublishAsync<TEvent>(TEvent @event, CancellationToken cancellationToken = default)
        where TEvent : IDomainEvent;
}
