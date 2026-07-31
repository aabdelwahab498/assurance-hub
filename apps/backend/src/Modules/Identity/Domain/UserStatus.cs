namespace Asap.Modules.Identity.Domain;

/// <summary>
/// Lifecycle state of a platform user. Deliberately minimal: no organization, role or plan state
/// exists in Volume 3.1.
/// </summary>
public enum UserStatus
{
    /// <summary>Created but not yet confirmed; may not authenticate.</summary>
    Pending = 0,

    /// <summary>May authenticate.</summary>
    Active = 1,

    /// <summary>Blocked by an operator; may not authenticate and existing sessions are revoked.</summary>
    Suspended = 2,
}
