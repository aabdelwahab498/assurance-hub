using System.Net;
using System.Net.Sockets;
using Asap.Shared.Results;

namespace Asap.Modules.Security.Domain;

/// <summary>Target definition passed into a VulnRevealer scan request.</summary>
public sealed record ScanTargetSpec(string Label, string Type, string Identifier);

/// <summary>Explicit operator authorization required before any scan is accepted.</summary>
public sealed record ScanAuthorizationAttestation(
    string AuthorizedBy,
    string ScopeStatement,
    IReadOnlyList<string> AllowedHosts,
    IReadOnlyList<string> AllowedPaths,
    DateTimeOffset ConfirmedAt,
    string? ReferenceTicket = null);

/// <summary>
/// Enforces authorization and SSRF / path-traversal guardrails at the domain boundary
/// before any scan job is persisted or dispatched to a worker.
/// </summary>
public static class ScanScopeGuard
{
    private static readonly HashSet<string> AllowedTargetTypes = new(StringComparer.OrdinalIgnoreCase)
    {
        "repository",
        "project",
        "local-code",
        "url",
        "api",
        "domain",
        "application",
    };

    public static Result Validate(
        VulnRevealerMode mode,
        IReadOnlyList<ScanTargetSpec> targets,
        ScanAuthorizationAttestation? authorization)
    {
        if (authorization is null)
        {
            return Result.Failure(Error.Validation(
                "Explicit scope authorization is required before launching a VulnRevealer scan."));
        }

        if (string.IsNullOrWhiteSpace(authorization.AuthorizedBy))
        {
            return Result.Failure(Error.Validation("Authorization must record who approved the scan scope."));
        }

        if (string.IsNullOrWhiteSpace(authorization.ScopeStatement) || authorization.ScopeStatement.Trim().Length < 8)
        {
            return Result.Failure(Error.Validation("A clear scope statement (at least 8 characters) is required."));
        }

        if (targets.Count == 0)
        {
            return Result.Failure(Error.Validation("At least one scan target is required."));
        }

        foreach (var target in targets)
        {
            var targetResult = ValidateTarget(mode, target, authorization);
            if (targetResult.IsFailure)
            {
                return targetResult;
            }
        }

        return Result.Success();
    }

    private static Result ValidateTarget(
        VulnRevealerMode mode,
        ScanTargetSpec target,
        ScanAuthorizationAttestation authorization)
    {
        if (string.IsNullOrWhiteSpace(target.Identifier))
        {
            return Result.Failure(Error.Validation("Target identifier cannot be empty."));
        }

        var normalizedType = (target.Type ?? string.Empty).Trim().ToLowerInvariant();
        if (!AllowedTargetTypes.Contains(normalizedType))
        {
            return Result.Failure(Error.Validation($"Unsupported target type '{target.Type}'."));
        }

        var isCodeTarget = normalizedType is "repository" or "project" or "local-code";
        var isWebTarget = normalizedType is "url" or "api" or "domain" or "application";

        if (mode == VulnRevealerMode.StaticCode && !isCodeTarget)
        {
            return Result.Failure(Error.Validation("StaticCode mode accepts code/repository targets only."));
        }

        if (mode == VulnRevealerMode.PassiveWebApi && !isWebTarget)
        {
            return Result.Failure(Error.Validation("PassiveWebApi mode accepts URL/API targets only."));
        }

        return isWebTarget
            ? ValidateWebTarget(target.Identifier, authorization.AllowedHosts)
            : ValidateCodeTarget(target.Identifier, authorization.AllowedPaths);
    }

    private static Result ValidateCodeTarget(string identifier, IReadOnlyList<string> allowedPaths)
    {
        var trimmed = identifier.Trim();
        if (trimmed.Contains("..", StringComparison.Ordinal) || trimmed.Contains('\0', StringComparison.Ordinal))
        {
            return Result.Failure(Error.Validation("Code target path contains forbidden traversal characters."));
        }

        if (allowedPaths.Count > 0 && !allowedPaths.Any(p =>
                !string.IsNullOrWhiteSpace(p) &&
                trimmed.StartsWith(p.Trim(), StringComparison.OrdinalIgnoreCase)))
        {
            return Result.Failure(Error.Forbidden(
                $"Code target '{trimmed}' is outside the authorized path allowlist."));
        }

        return Result.Success();
    }

    private static Result ValidateWebTarget(string identifier, IReadOnlyList<string> allowedHosts)
    {
        var trimmed = identifier.Trim();
        if (!Uri.TryCreate(trimmed, UriKind.Absolute, out var uri))
        {
            return Result.Failure(Error.Validation($"Target '{trimmed}' must be a valid absolute HTTP(S) URL."));
        }

        if (!string.Equals(uri.Scheme, Uri.UriSchemeHttp, StringComparison.OrdinalIgnoreCase) &&
            !string.Equals(uri.Scheme, Uri.UriSchemeHttps, StringComparison.OrdinalIgnoreCase))
        {
            return Result.Failure(Error.Validation("Only HTTP and HTTPS targets are permitted."));
        }

        if (!string.IsNullOrEmpty(uri.UserInfo))
        {
            return Result.Failure(Error.Validation("Embedded credentials in target URLs are forbidden."));
        }

        var host = uri.Host.Trim().TrimEnd('.').ToLowerInvariant();
        if (string.IsNullOrWhiteSpace(host))
        {
            return Result.Failure(Error.Validation("Target URL must specify a host."));
        }

        if (IsForbiddenHost(host))
        {
            return Result.Failure(Error.Forbidden(
                $"Target host '{host}' is blocked by SSRF protection (loopback, private, or metadata address)."));
        }

        if (allowedHosts.Count == 0)
        {
            return Result.Failure(Error.Validation(
                "Web/API scans must explicitly list authorized target hostnames in allowedHosts."));
        }

        var isAllowed = allowedHosts.Any(entry => MatchesAllowedHost(host, entry));
        if (!isAllowed)
        {
            return Result.Failure(Error.Forbidden(
                $"Target host '{host}' is not present in the authorized allowedHosts scope."));
        }

        return Result.Success();
    }

    private static bool MatchesAllowedHost(string host, string allowedEntry)
    {
        var normalized = allowedEntry.Trim().TrimEnd('.').ToLowerInvariant();
        if (string.IsNullOrEmpty(normalized))
        {
            return false;
        }

        if (normalized.StartsWith("*.", StringComparison.Ordinal))
        {
            var suffix = normalized[1..];
            return host.EndsWith(suffix, StringComparison.Ordinal) && host.Length > suffix.Length;
        }

        return string.Equals(host, normalized, StringComparison.Ordinal);
    }

    public static bool IsForbiddenHost(string host)
    {
        if (host is "localhost" or "metadata.google.internal" ||
            host.EndsWith(".localhost", StringComparison.Ordinal) ||
            host.EndsWith(".local", StringComparison.Ordinal) ||
            host.EndsWith(".internal", StringComparison.Ordinal))
        {
            return true;
        }

        if (!IPAddress.TryParse(host, out var ip))
        {
            return false;
        }

        if (ip.IsIPv4MappedToIPv6)
        {
            ip = ip.MapToIPv4();
        }

        if (IPAddress.IsLoopback(ip) || IPAddress.Any.Equals(ip) || IPAddress.IPv6Any.Equals(ip))
        {
            return true;
        }

        if (ip.AddressFamily == AddressFamily.InterNetwork)
        {
            var bytes = ip.GetAddressBytes();
            return bytes[0] == 0
                || bytes[0] == 10
                || bytes[0] == 127
                || (bytes[0] == 169 && bytes[1] == 254)
                || (bytes[0] == 172 && bytes[1] >= 16 && bytes[1] <= 31)
                || (bytes[0] == 192 && bytes[1] == 168)
                || (bytes[0] == 100 && bytes[1] >= 64 && bytes[1] <= 127);
        }

        if (ip.AddressFamily == AddressFamily.InterNetworkV6)
        {
            var bytes = ip.GetAddressBytes();
            return ip.IsIPv6LinkLocal
                || ip.IsIPv6SiteLocal
                || ip.IsIPv6Multicast
                || (bytes[0] & 0xFE) == 0xFC;
        }

        return false;
    }
}
