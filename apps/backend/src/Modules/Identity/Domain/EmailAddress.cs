using System.Globalization;
using Asap.Domain.Primitives;
using Asap.Shared.Results;

namespace Asap.Modules.Identity.Domain;

/// <summary>
/// An email address that is always stored normalized (trimmed, lower-cased with the invariant
/// culture) so uniqueness and lookup can never depend on the caller's casing or locale.
/// </summary>
public sealed record EmailAddress : ValueObject
{
    private EmailAddress(string value) => Value = value;

    public string Value { get; }

    public static Result<EmailAddress> Create(string? candidate)
    {
        var trimmed = candidate?.Trim() ?? string.Empty;

        if (trimmed.Length == 0)
        {
            return Error.Validation("Email is required.");
        }

        if (trimmed.Length > 320)
        {
            return Error.Validation("Email must not exceed 320 characters.");
        }

        var at = trimmed.IndexOf('@', StringComparison.Ordinal);
        var dot = trimmed.LastIndexOf('.');
        var shaped = at > 0
            && dot > at + 1
            && dot < trimmed.Length - 1
            && !trimmed.Contains(' ', StringComparison.Ordinal)
            && trimmed.IndexOf('@', at + 1) < 0;

        return shaped
            ? new EmailAddress(trimmed.ToLower(CultureInfo.InvariantCulture))
            : Error.Validation("Email is not a valid address.");
    }

    public override string ToString() => Value;
}
