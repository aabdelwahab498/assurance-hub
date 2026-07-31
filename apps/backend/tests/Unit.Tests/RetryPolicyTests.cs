using Asap.Shared.Abstractions;
using Xunit;

namespace Asap.Unit.Tests;

/// <summary>The retry policy is a pure value type, so its backoff curve is verified exactly.</summary>
public sealed class RetryPolicyTests
{
    [Fact]
    public void Backoff_Grows_Exponentially_From_The_Initial_Delay()
    {
        var policy = new RetryPolicy(5, TimeSpan.FromSeconds(1), 2.0, TimeSpan.FromMinutes(5));

        Assert.Equal(TimeSpan.FromSeconds(1), policy.DelayForAttempt(1));
        Assert.Equal(TimeSpan.FromSeconds(2), policy.DelayForAttempt(2));
        Assert.Equal(TimeSpan.FromSeconds(4), policy.DelayForAttempt(3));
    }

    [Fact]
    public void Backoff_Is_Capped_By_MaxDelay()
    {
        var policy = new RetryPolicy(20, TimeSpan.FromSeconds(1), 2.0, TimeSpan.FromSeconds(10));

        Assert.Equal(TimeSpan.FromSeconds(10), policy.DelayForAttempt(12));
    }

    [Fact]
    public void Retry_Stops_At_MaxAttempts()
    {
        var policy = new RetryPolicy(3);

        Assert.True(policy.ShouldRetry(1));
        Assert.True(policy.ShouldRetry(2));
        Assert.False(policy.ShouldRetry(3));
    }

    [Fact]
    public void Default_Policy_Is_Bounded()
    {
        Assert.Equal(5, RetryPolicy.Default.MaxAttempts);
        Assert.False(RetryPolicy.Default.ShouldRetry(5));
    }
}
