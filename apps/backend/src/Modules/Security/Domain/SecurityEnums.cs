namespace Asap.Modules.Security.Domain;

public enum ScanProfileKind
{
    Quick = 0,
    Full = 1,
    Scheduled = 2,
    Custom = 3,
}

public enum VulnRevealerMode
{
    StaticCode = 0,
    PassiveWebApi = 1,
    HybridSafe = 2,
    Reverify = 3,
}

public enum SandboxIsolationMode
{
    RestrictedSubprocess = 0,
    DockerSandbox = 1,
}

public enum SecurityScanStatus
{
    Queued = 0,
    Starting = 1,
    Running = 2,
    Completed = 3,
    Failed = 4,
    Cancelled = 5,
}

public enum ReportLanguage
{
    Ar = 0,
    En = 1,
}
