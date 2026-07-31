using Asap.Shared.Events;

namespace Asap.Domain.Primitives;

/// <summary>Identity-based entity base type.</summary>
public abstract class Entity(Guid id) : IEquatable<Entity>
{
    private readonly List<IDomainEvent> _domainEvents = [];

    public Guid Id { get; } = id;

    public IReadOnlyCollection<IDomainEvent> DomainEvents => _domainEvents.AsReadOnly();

    protected void Raise(IDomainEvent domainEvent) => _domainEvents.Add(domainEvent);

    public void ClearDomainEvents() => _domainEvents.Clear();

    public bool Equals(Entity? other) => other is not null && other.GetType() == GetType() && other.Id == Id;

    public override bool Equals(object? obj) => obj is Entity entity && Equals(entity);

    public override int GetHashCode() => HashCode.Combine(GetType(), Id);
}

/// <summary>Consistency and transaction boundary. Only aggregates are persisted directly.</summary>
public abstract class AggregateRoot(Guid id) : Entity(id);

/// <summary>Structural-equality value object base type.</summary>
public abstract record ValueObject;
