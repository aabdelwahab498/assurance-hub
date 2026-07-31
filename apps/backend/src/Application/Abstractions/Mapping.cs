namespace Asap.Application.Abstractions;

/// <summary>
/// Explicit DTO mapping contract. Deliberately hand-written rather than convention-based so the
/// wire shape stays identical to packages/contracts and cannot drift silently.
/// </summary>
public interface IMapper<in TSource, out TDestination>
{
    TDestination Map(TSource source);
}

/// <summary>Resolves a registered mapper at runtime when the pair is only known generically.</summary>
public interface IMapperResolver
{
    IMapper<TSource, TDestination> Resolve<TSource, TDestination>();
}
