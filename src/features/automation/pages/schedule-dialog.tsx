import { useEffect } from "react";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import type { Schedule, TriggerKind } from "@/services/automation/types";
import type { TestSuite } from "@/services/automation/types";
import type { TestEnvironment } from "@/services/automation/types";
import type { BrowserTarget } from "@/services/automation/types";

const scheduleSchema = z.object({
  name: z.string().min(2, "Name is required"),
  suiteId: z.string().min(1, "Select a suite"),
  cronExpression: z.string().min(5, "Enter a valid cron expression"),
  timezone: z.string().min(1, "Select a timezone"),
  environmentId: z.string().min(1, "Select an environment"),
  browserIds: z.array(z.string()).min(1, "Select at least one browser"),
  triggers: z.array(z.string()).min(1, "Select at least one trigger"),
});

export type ScheduleFormValues = z.infer<typeof scheduleSchema>;

const timezones = ["UTC", "Europe/Stockholm", "America/Bogota", "America/New_York", "Asia/Singapore"];
const triggerOptions: TriggerKind[] = ["manual", "schedule", "git-push", "pull-request", "api"];

export function ScheduleDialog({
  open,
  onOpenChange,
  schedule,
  suites,
  environments,
  browsers,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  schedule: Schedule | null;
  suites: TestSuite[];
  environments: TestEnvironment[];
  browsers: BrowserTarget[];
  onSubmit: (values: ScheduleFormValues) => Promise<void>;
}) {
  const form = useForm<ScheduleFormValues>({
    resolver: zodResolver(scheduleSchema),
    defaultValues: {
      name: "",
      suiteId: "",
      cronExpression: "0 2 * * *",
      timezone: "UTC",
      environmentId: "",
      browserIds: [],
      triggers: ["schedule"],
    },
  });

  useEffect(() => {
    if (!open) return;
    form.reset(
      schedule
        ? {
            name: schedule.name,
            suiteId: schedule.suiteId,
            cronExpression: schedule.cronExpression,
            timezone: schedule.timezone,
            environmentId: schedule.environmentId,
            browserIds: schedule.browserIds,
            triggers: schedule.triggers,
          }
        : {
            name: "",
            suiteId: "",
            cronExpression: "0 2 * * *",
            timezone: "UTC",
            environmentId: "",
            browserIds: [],
            triggers: ["schedule"],
          },
    );
  }, [open, schedule, form]);

  const submit = form.handleSubmit(async (values) => {
    try {
      await onSubmit(values);
      onOpenChange(false);
    } catch {
      toast.error("Failed to save schedule");
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{schedule ? "Edit schedule" : "New schedule"}</DialogTitle>
          <DialogDescription>
            Configure the cadence, environment and browsers this schedule will run against.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="sch-name">Name</Label>
            <Input id="sch-name" {...form.register("name")} />
            {form.formState.errors.name && (
              <p className="text-xs text-critical">{form.formState.errors.name.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label>Suite</Label>
            <Controller
              control={form.control}
              name="suiteId"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger aria-label="Suite">
                    <SelectValue placeholder="Select suite" />
                  </SelectTrigger>
                  <SelectContent>
                    {suites.map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        {s.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {form.formState.errors.suiteId && (
              <p className="text-xs text-critical">{form.formState.errors.suiteId.message}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="sch-cron">Cron expression</Label>
              <Input id="sch-cron" className="font-mono" {...form.register("cronExpression")} />
              {form.formState.errors.cronExpression && (
                <p className="text-xs text-critical">{form.formState.errors.cronExpression.message}</p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label>Timezone</Label>
              <Controller
                control={form.control}
                name="timezone"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger aria-label="Timezone">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {timezones.map((tz) => (
                        <SelectItem key={tz} value={tz}>
                          {tz}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Environment</Label>
            <Controller
              control={form.control}
              name="environmentId"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger aria-label="Environment">
                    <SelectValue placeholder="Select environment" />
                  </SelectTrigger>
                  <SelectContent>
                    {environments.map((e) => (
                      <SelectItem key={e.id} value={e.id}>
                        {e.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {form.formState.errors.environmentId && (
              <p className="text-xs text-critical">{form.formState.errors.environmentId.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label>Browsers</Label>
            <Controller
              control={form.control}
              name="browserIds"
              render={({ field }) => (
                <div className="flex flex-wrap gap-3 rounded-md border border-border p-2.5">
                  {browsers.map((b) => (
                    <label key={b.id} className="flex items-center gap-1.5 text-xs">
                      <Checkbox
                        checked={field.value.includes(b.id)}
                        onCheckedChange={(checked) =>
                          field.onChange(
                            checked ? [...field.value, b.id] : field.value.filter((id) => id !== b.id),
                          )
                        }
                        aria-label={b.label}
                      />
                      {b.label}
                    </label>
                  ))}
                </div>
              )}
            />
            {form.formState.errors.browserIds && (
              <p className="text-xs text-critical">{form.formState.errors.browserIds.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label>Triggers</Label>
            <Controller
              control={form.control}
              name="triggers"
              render={({ field }) => (
                <div className="flex flex-wrap gap-3 rounded-md border border-border p-2.5">
                  {triggerOptions.map((t) => (
                    <label key={t} className="flex items-center gap-1.5 text-xs capitalize">
                      <Checkbox
                        checked={field.value.includes(t)}
                        onCheckedChange={(checked) =>
                          field.onChange(checked ? [...field.value, t] : field.value.filter((v) => v !== t))
                        }
                        aria-label={t}
                      />
                      {t.replace("-", " ")}
                    </label>
                  ))}
                </div>
              )}
            />
            {form.formState.errors.triggers && (
              <p className="text-xs text-critical">{form.formState.errors.triggers.message}</p>
            )}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={form.formState.isSubmitting}>
              {schedule ? "Save changes" : "Create schedule"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
