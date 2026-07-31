using System.Reflection;
using Xunit;

namespace Asap.Architecture.Tests;

/// <summary>
/// Guards the Clean Architecture dependency rule at build time.
/// These tests fail the build if an inner layer starts referencing an outer one.
/// </summary>
public sealed class LayerDependencyTests
{
    private static readonly Assembly Shared = typeof(Asap.Shared.Results.Result).Assembly;
    private static readonly Assembly Domain = typeof(Asap.Domain.Primitives.Entity).Assembly;
    private static readonly Assembly Application = typeof(Asap.Application.DependencyInjection).Assembly;
    private static readonly Assembly Modules = typeof(Asap.Modules.ModuleRegistry).Assembly;
    private static readonly Assembly Infrastructure = typeof(Asap.Infrastructure.DependencyInjection).Assembly;

    private static IEnumerable<string> ReferencesOf(Assembly assembly) =>
        assembly.GetReferencedAssemblies()
            .Select(a => a.Name!)
            .Where(n => n.StartsWith("Asap.", StringComparison.Ordinal));

    private static IEnumerable<string> AllReferencesOf(Assembly assembly) =>
        assembly.GetReferencedAssemblies().Select(a => a.Name!);

    [Fact]
    public void Shared_Has_No_Internal_Dependencies() => Assert.Empty(ReferencesOf(Shared));

    [Fact]
    public void Domain_Depends_Only_On_Shared() =>
        Assert.All(ReferencesOf(Domain), name => Assert.Equal("Asap.Shared", name));

    [Fact]
    public void Application_Does_Not_Depend_On_Infrastructure() =>
        Assert.DoesNotContain("Asap.Infrastructure", ReferencesOf(Application));

    [Fact]
    public void Application_Does_Not_Depend_On_Api() =>
        Assert.DoesNotContain("Asap.Api", ReferencesOf(Application));

    [Fact]
    public void Modules_Do_Not_Depend_On_Infrastructure_Or_Api()
    {
        Assert.DoesNotContain("Asap.Infrastructure", ReferencesOf(Modules));
        Assert.DoesNotContain("Asap.Api", ReferencesOf(Modules));
    }

    [Fact]
    public void Domain_Does_Not_Depend_On_Application() =>
        Assert.DoesNotContain("Asap.Application", ReferencesOf(Domain));

    [Fact]
    public void Domain_And_Shared_Are_Framework_Agnostic()
    {
        foreach (var assembly in new[] { Shared, Domain })
        {
            Assert.DoesNotContain(
                AllReferencesOf(assembly),
                name => name.StartsWith("Microsoft.AspNetCore", StringComparison.Ordinal)
                    || name.StartsWith("Microsoft.EntityFrameworkCore", StringComparison.Ordinal));
        }
    }

    [Fact]
    public void Application_Does_Not_Depend_On_AspNetCore() =>
        Assert.DoesNotContain(
            AllReferencesOf(Application),
            name => name.StartsWith("Microsoft.AspNetCore", StringComparison.Ordinal));

    [Fact]
    public void No_Controllers_Or_Repositories_Exist()
    {
        foreach (var assembly in new[] { Shared, Domain, Application, Modules, Infrastructure })
        {
            Assert.DoesNotContain(
                assembly.GetTypes(),
                type => type.Name.EndsWith("Controller", StringComparison.Ordinal)
                    || type.Name.EndsWith("Repository", StringComparison.Ordinal));
        }
    }

    /// <summary>
    /// Exactly one DbContext may exist, it must live in Infrastructure, and it must declare no DbSet:
    /// Volume 2.2 ships persistence infrastructure without a single entity or table.
    /// </summary>
    [Fact]
    public void Only_Infrastructure_Owns_A_DbContext_And_It_Has_No_Entities()
    {
        foreach (var assembly in new[] { Shared, Domain, Application, Modules })
        {
            Assert.DoesNotContain(
                assembly.GetTypes(),
                type => type.Name.EndsWith("DbContext", StringComparison.Ordinal));
        }

        var contexts = Infrastructure.GetTypes()
            .Where(type => type.Name.EndsWith("DbContext", StringComparison.Ordinal))
            .ToList();

        Assert.Single(contexts);
        Assert.DoesNotContain(
            contexts[0].GetProperties(),
            property => property.PropertyType.IsGenericType
                && property.PropertyType.Name.StartsWith("DbSet", StringComparison.Ordinal));
    }

    [Fact]
    public void Application_Does_Not_Depend_On_A_Broker_Cache_Or_Orm() =>
        Assert.DoesNotContain(
            AllReferencesOf(Application),
            name => name.StartsWith("Microsoft.EntityFrameworkCore", StringComparison.Ordinal)
                || name.StartsWith("StackExchange.Redis", StringComparison.Ordinal)
                || name.StartsWith("RabbitMQ", StringComparison.Ordinal)
                || name.StartsWith("Npgsql", StringComparison.Ordinal));
}
