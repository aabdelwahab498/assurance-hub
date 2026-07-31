using System.Reflection;
using Xunit;

namespace Asap.Architecture.Tests;

/// <summary>
/// Guards the Clean Architecture dependency rule at build time.
/// These tests fail the build if an inner layer starts referencing an outer one.
/// </summary>
public sealed class LayerDependencyTests
{
    private static IEnumerable<string> ReferencesOf(Assembly assembly) =>
        assembly.GetReferencedAssemblies().Select(a => a.Name!).Where(n => n.StartsWith("Asap.", StringComparison.Ordinal));

    [Fact]
    public void Shared_Has_No_Internal_Dependencies() =>
        Assert.Empty(ReferencesOf(typeof(Shared.Results.Result).Assembly));

    [Fact]
    public void Domain_Depends_Only_On_Shared() =>
        Assert.All(ReferencesOf(typeof(Domain.Primitives.Entity).Assembly), name => Assert.Equal("Asap.Shared", name));

    [Fact]
    public void Application_Does_Not_Depend_On_Infrastructure() =>
        Assert.DoesNotContain("Asap.Infrastructure", ReferencesOf(typeof(Application.DependencyInjection).Assembly));

    [Fact]
    public void Application_Does_Not_Depend_On_Api() =>
        Assert.DoesNotContain("Asap.Api", ReferencesOf(typeof(Application.DependencyInjection).Assembly));

    [Fact]
    public void Domain_Does_Not_Depend_On_Application() =>
        Assert.DoesNotContain("Asap.Application", ReferencesOf(typeof(Domain.Primitives.Entity).Assembly));
}
