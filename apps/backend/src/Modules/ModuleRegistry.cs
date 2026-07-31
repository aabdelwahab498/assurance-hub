namespace Asap.Modules;

/// <summary>
/// Declares the bounded contexts of the modular monolith. Folders only in Volume 1:
/// each module owns Application/, Domain/, Infrastructure/ and Contracts/ subfolders and is
/// extractable into its own assembly (and later service) without moving code across layers.
/// </summary>
public static class ModuleRegistry
{
    public static readonly IReadOnlyList<string> Modules =
    [
        "Identity", "Organizations", "Workspaces", "Projects", "Missions", "Findings",
        "Security", "SEO", "Remediation", "Release", "Reports", "Notifications", "Team", "Settings"
    ];
}
