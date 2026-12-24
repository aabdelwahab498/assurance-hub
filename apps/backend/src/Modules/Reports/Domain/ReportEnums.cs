namespace Asap.Modules.Reports.Domain;

public enum ReportFormat
{
    Html = 0,
    Markdown = 1,
    Json = 2,
    Sarif = 3,
    Csv = 4,
    Pdf = 5,
}

public enum ReportLanguage
{
    Ar = 0,
    En = 1,
}

public enum ReportStatus
{
    Queued = 0,
    Generating = 1,
    Ready = 2,
    Failed = 3,
}
