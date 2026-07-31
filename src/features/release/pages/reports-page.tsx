import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { CalendarClock, FileDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ManagementLayout } from "@/shared/layouts";
import { LoadingState, ToneBadge } from "@/shared/components";
import { ExportFormat } from "@/shared/enums";
import { releaseReportService } from "@/services/release";
import { currentAssessmentQuery, releaseReportsQuery } from "../queries";

export function ReportsPage() {
  const assessment = useQuery(currentAssessmentQuery());
  const reports = useQuery(releaseReportsQuery());

  return (
    <ManagementLayout
      title="Release Reports"
      description="Executive, technical and compliance reporting packs generated from the current assessment."
    >
      {reports.isLoading && <LoadingState label="Loading report definitions…" />}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {(reports.data ?? []).map((report) => (
          <article key={report.id} className="panel flex flex-col gap-3 p-4">
            <div>
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold">{report.name}</h3>
                <ToneBadge tone="muted">{report.audience}</ToneBadge>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">{report.description}</p>
            </div>
            <ul className="space-y-1 text-[11px] text-muted-foreground">
              {report.sections.map((section) => (
                <li key={section} className="flex items-center gap-1.5">
                  <span className="size-1 rounded-full bg-muted-foreground" />
                  {section}
                </li>
              ))}
            </ul>
            <div className="mt-auto flex gap-2">
              <Button
                size="sm"
                variant="outline"
                className="flex-1"
                onClick={() =>
                  releaseReportService
                    .generate(report.id, assessment.data?.id ?? "", ExportFormat.Pdf)
                    .then(() => toast.success(`${report.name} generated.`))
                }
              >
                <FileDown className="size-3.5" /> Generate
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() =>
                  releaseReportService
                    .schedule(report.id, "0 8 * * 1")
                    .then(() => toast.success(`${report.name} scheduled weekly.`))
                }
              >
                <CalendarClock className="size-3.5" /> Schedule
              </Button>
            </div>
          </article>
        ))}
      </div>
    </ManagementLayout>
  );
}
