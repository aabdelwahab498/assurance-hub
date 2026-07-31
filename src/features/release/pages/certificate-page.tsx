import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Download, Stamp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ManagementLayout } from "@/shared/layouts";
import { ErrorState, LoadingState } from "@/shared/components";
import { CertificateViewer } from "@/shared/components/release";
import { certificateService } from "@/services/release";
import { ExportFormat } from "@/shared/enums";
import { certificateQuery, currentAssessmentQuery } from "../queries";

export function CertificatePage() {
  const client = useQueryClient();
  const assessment = useQuery(currentAssessmentQuery());
  const id = assessment.data?.id ?? "";
  const certificate = useQuery({ ...certificateQuery(id), enabled: Boolean(id) });

  return (
    <ManagementLayout
      title="Release Certificate"
      description="The signed, auditable attestation that this build met every release readiness criterion."
      actions={
        <Button
          size="sm"
          onClick={() =>
            certificateService.issue(id).then(() => {
              client.invalidateQueries({ queryKey: ["release", "certificate", id] });
              toast.success("Certificate issued.");
            })
          }
        >
          <Stamp className="size-3.5" /> Issue certificate
        </Button>
      }
    >
      {certificate.isError && <ErrorState onRetry={() => certificate.refetch()} />}
      {certificate.isLoading && <LoadingState label="Loading certificate…" />}
      {certificate.data && (
        <CertificateViewer
          certificate={certificate.data}
          actions={
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => certificateService.download(certificate.data!.id, ExportFormat.Pdf)}
              >
                <Download className="size-3.5" /> PDF
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => certificateService.download(certificate.data!.id, ExportFormat.Json)}
              >
                <Download className="size-3.5" /> JSON
              </Button>
            </div>
          }
        />
      )}
    </ManagementLayout>
  );
}
