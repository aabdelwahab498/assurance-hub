import { useEffect, useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ConfirmationDialog } from "@/shared/components";
import { ExportFormat } from "@/shared/enums";
import type { ReportDefinition, ScheduledReport, ScheduledReportDraft } from "@/services/reports/types";

const schema = z.object({
  reportId: z.string().min(1, "Select a report"),
  frequency: z.enum(["daily", "weekly", "monthly", "custom"]),
  cron: z.string().min(5, "Enter a valid cron expression"),
  format: z.string().min(1, "Select an export format"),
  recipients: z.string().min(1, "Add at least one recipient"),
  enabled: z.boolean(),
});
type FormValues = z.infer<typeof schema>;

const cronByFrequency: Record<FormValues["frequency"], string> = {
  daily: "0 6 * * *",
  weekly: "0 7 * * 1",
  monthly: "0 8 1 * *",
  custom: "0 */6 * * *",
};

function toDefaults(reports: ReportDefinition[], schedule: ScheduledReport | null): FormValues {
  if (schedule) {
    return {
      reportId: schedule.reportId,
      frequency: schedule.frequency,
      cron: schedule.cron,
      format: schedule.format,
      recipients: schedule.recipients.join(", "),
      enabled: schedule.enabled,
    };
  }
  return {
    reportId: reports[0]?.id ?? "",
    frequency: "weekly",
    cron: cronByFrequency.weekly,
    format: reports[0]?.formats[0] ?? ExportFormat.Pdf,
    recipients: "",
    enabled: true,
  };
}

export function ScheduledReportDialog({
  open,
  onOpenChange,
  schedule,
  reports,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  schedule: ScheduledReport | null;
  reports: ReportDefinition[];
  onSubmit: (draft: ScheduledReportDraft) => Promise<void>;
}) {
  const [confirmClose, setConfirmClose] = useState(false);
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: toDefaults(reports, schedule),
  });

  useEffect(() => {
    if (open) form.reset(toDefaults(reports, schedule));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, schedule]);

  const selectedReport = reports.find((r) => r.id === form.watch("reportId"));

  const requestClose = () => {
    if (form.formState.isDirty) setConfirmClose(true);
    else onOpenChange(false);
  };

  const submit = form.handleSubmit(async (values) => {
    try {
      await onSubmit({
        reportId: values.reportId,
        frequency: values.frequency,
        cron: values.cron,
        format: values.format as ScheduledReportDraft["format"],
        recipients: values.recipients.split(",").map((r) => r.trim()).filter(Boolean),
        enabled: values.enabled,
      });
      onOpenChange(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to save schedule");
    }
  });

  return (
    <>
      <Dialog open={open} onOpenChange={(o) => (!o ? requestClose() : onOpenChange(o))}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{schedule ? "Edit scheduled report" : "New scheduled report"}</DialogTitle>
            <DialogDescription>
              Configure the cadence, format and recipients for automated delivery.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={submit} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Report</Label>
              <Controller
                control={form.control}
                name="reportId"
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onValueChange={(v) => {
                      field.onChange(v);
                      const report = reports.find((r) => r.id === v);
                      if (report && !report.formats.includes(form.getValues("format") as never)) {
                        form.setValue("format", report.formats[0], { shouldDirty: true });
                      }
                    }}
                  >
                    <SelectTrigger aria-label="Report">
                      <SelectValue placeholder="Select report" />
                    </SelectTrigger>
                    <SelectContent>
                      {reports.map((r) => (
                        <SelectItem key={r.id} value={r.id}>
                          {r.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              {form.formState.errors.reportId && (
                <p className="text-xs text-critical">{form.formState.errors.reportId.message}</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Frequency</Label>
                <Controller
                  control={form.control}
                  name="frequency"
                  render={({ field }) => (
                    <Select
                      value={field.value}
                      onValueChange={(v) => {
                        field.onChange(v);
                        form.setValue("cron", cronByFrequency[v as FormValues["frequency"]], { shouldDirty: true });
                      }}
                    >
                      <SelectTrigger aria-label="Frequency">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {(["daily", "weekly", "monthly", "custom"] as const).map((f) => (
                          <SelectItem key={f} value={f}>
                            {f[0].toUpperCase() + f.slice(1)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="sr-cron">Cron expression</Label>
                <Input id="sr-cron" className="font-mono" {...form.register("cron")} />
                {form.formState.errors.cron && (
                  <p className="text-xs text-critical">{form.formState.errors.cron.message}</p>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Format</Label>
              <Controller
                control={form.control}
                name="format"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger aria-label="Format">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(selectedReport?.formats ?? Object.values(ExportFormat)).map((f) => (
                        <SelectItem key={f} value={f}>
                          {f.toUpperCase()}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="sr-recipients">Recipients (comma separated)</Label>
              <Input id="sr-recipients" placeholder="name@company.com, ops@company.com" {...form.register("recipients")} />
              {form.formState.errors.recipients && (
                <p className="text-xs text-critical">{form.formState.errors.recipients.message}</p>
              )}
            </div>

            <div className="flex items-center justify-between rounded-md border border-border p-3">
              <div>
                <p className="text-sm font-medium">Enabled</p>
                <p className="text-xs text-muted-foreground">Pause delivery without deleting the schedule.</p>
              </div>
              <Controller
                control={form.control}
                name="enabled"
                render={({ field }) => (
                  <Switch checked={field.value} onCheckedChange={field.onChange} aria-label="Enabled" />
                )}
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={requestClose}>
                Cancel
              </Button>
              <Button type="submit" disabled={form.formState.isSubmitting || !form.formState.isDirty}>
                {schedule ? "Save changes" : "Create schedule"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmationDialog
        open={confirmClose}
        onOpenChange={setConfirmClose}
        title="Discard unsaved changes?"
        description="You have unsaved changes to this schedule. Closing now will discard them."
        confirmLabel="Discard"
        destructive
        onConfirm={() => {
          setConfirmClose(false);
          onOpenChange(false);
        }}
      />
    </>
  );
}
