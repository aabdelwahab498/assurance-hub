using Asap.Domain.Primitives;
using Asap.Shared.Results;

namespace Asap.Modules.Identity.Domain;

/// <summary>
/// The user aggregate: the platform's unit of identity. It owns its email, display name, lifecycle
/// status and credential material, and nothing else — organization ownership, roles and permissions
/// belong to later volumes and must not leak in here.
/// </summary>
public sealed class User : AggregateRoot, IAuditable
{
    /// <summary>EF Core materialization constructor.</summary>
    private User(Guid id, string email, string displayName, string passwordHash, UserStatus status, DateTimeOffset createdAt)
        : base(id)
    {
        Email = email;
        DisplayName = displayName;
        PasswordHash = passwordHash;
        Status = status;
        CreatedAt = createdAt;
        UpdatedAt = createdAt;
    }

    public string Email { get; private set; }

    public string DisplayName { get; private set; }

    /// <summary>Opaque, algorithm-tagged hash produced by the password hasher. Never a plaintext secret.</summary>
    public string PasswordHash { get; private set; }

    public UserStatus Status { get; private set; }

    public DateTimeOffset CreatedAt { get; }

    public DateTimeOffset UpdatedAt { get; private set; }

    public DateTimeOffset? LastLoginAt { get; private set; }

    string? IAuditable.CreatedBy => null;

    string? IAuditable.UpdatedBy => null;

    /// <summary>Creates a user. The caller supplies an already-hashed credential.</summary>
    public static Result<User> Create(
        EmailAddress email,
        string? displayName,
        string passwordHash,
        DateTimeOffset now,
        UserStatus status = UserStatus.Pending)
    {
        var nameResult = NormalizeDisplayName(displayName);
        if (nameResult.IsFailure)
        {
            return nameResult.Error!;
        }

        if (string.IsNullOrWhiteSpace(passwordHash))
        {
            return Error.Validation("A password hash is required to create a user.");
        }

        var user = new User(Guid.NewGuid(), email.Value, nameResult.Value, passwordHash, status, now);
        user.Raise(new UserCreated(user.Id, user.Email, now));
        return user;
    }

    public Result UpdateProfile(string? displayName, DateTimeOffset now)
    {
        var nameResult = NormalizeDisplayName(displayName);
        if (nameResult.IsFailure)
        {
            return Result.Failure(nameResult.Error!);
        }

        if (string.Equals(DisplayName, nameResult.Value, StringComparison.Ordinal))
        {
            return Result.Success();
        }

        DisplayName = nameResult.Value;
        UpdatedAt = now;
        Raise(new UserProfileUpdated(Id, DisplayName, now));
        return Result.Success();
    }

    /// <summary>Moves a pending user to active. Suspended users must be reinstated explicitly.</summary>
    public Result Activate(DateTimeOffset now)
    {
        if (Status == UserStatus.Active)
        {
            return Result.Success();
        }

        Status = UserStatus.Active;
        UpdatedAt = now;
        return Result.Success();
    }

    public Result Suspend(DateTimeOffset now)
    {
        Status = UserStatus.Suspended;
        UpdatedAt = now;
        return Result.Success();
    }

    /// <summary>Only an active user may authenticate; everything else is a domain refusal.</summary>
    public Result EnsureCanAuthenticate() =>
        Status == UserStatus.Active
            ? Result.Success()
            : Result.Failure(IdentityErrors.UserNotActive(Status));

    public Result RecordLogin(DateTimeOffset now)
    {
        var canAuthenticate = EnsureCanAuthenticate();
        if (canAuthenticate.IsFailure)
        {
            return canAuthenticate;
        }

        LastLoginAt = now;
        UpdatedAt = now;
        Raise(new UserSignedIn(Id, now));
        return Result.Success();
    }

    public void SetPasswordHash(string passwordHash, DateTimeOffset now)
    {
        PasswordHash = passwordHash;
        UpdatedAt = now;
    }

    private static Result<string> NormalizeDisplayName(string? displayName)
    {
        var trimmed = displayName?.Trim() ?? string.Empty;

        if (trimmed.Length == 0)
        {
            return Error.Validation("Display name is required.");
        }

        return trimmed.Length > 120
            ? Error.Validation("Display name must not exceed 120 characters.")
            : trimmed;
    }
}
