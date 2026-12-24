namespace Asap.Modules.Findings.Domain;

public enum FindingSeverity
{
    Critical = 0,
    High = 1,
    Medium = 2,
    Low = 3,
    Info = 4,
}

public enum FindingStatus
{
    Open = 0,
    Triaged = 1,
    InProgress = 2,
    Resolved = 3,
    Closed = 4,
    Reopened = 5,
    Ignored = 6,
}

public enum VerificationState
{
    Unverified = 0,
    Pending = 1,
    Passed = 2,
    Failed = 3,
    NeedsReview = 4,
}
