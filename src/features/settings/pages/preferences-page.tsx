import { useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { FormShell, PageState } from "@/shared/components";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Permission, ThemeMode } from "@/shared/enums";
import { preferencesService } from "@/services/platform-settings";
import { preferencesQuery } from "../queries";

const schema = z.object({
  theme: z.enum([ThemeMode.Light, ThemeMode.Dark, ThemeMode.System]),
  density: z.enum(["comfortable", "compact"]),
  language: z.string().min(2),
  weekStartsOn: z.enum(["sunday", "monday"]),
});
type FormValues = z.infer<typeof schema>;

const languages = [
  { value: "en-US", label: "English (US)" },
  { value: "en-GB", label: "English (UK)" },
  { value: "sv-SE", label: "Swedish" },
  { value: "de-DE", label: "German" },
  { value: "fr-FR", label: "French" },
];

export function PreferencesPage() {
  const query = useQuery(preferencesQuery());
  const queryClient = useQueryClient();

  return (
    <PageState
      isLoading={query.isLoading}
      isError={query.isError}
      error={query.error}
      onRetry={() => query.refetch()}
      isEmpty={!query.data}
      permission={Permission.SettingsManage}
      skeleton="spinner"
    >
      {query.data && (
        <FormShell<FormValues>
          schema={schema}
          defaultValues={query.data}
          successMessage="Preferences updated"
          onSubmit={async (values) => {
            const updated = await preferencesService.update(values);
            queryClient.setQueryData(preferencesQuery().queryKey, updated);
          }}
        >
          {(form) => (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Theme</Label>
                <Select
                  value={form.watch("theme")}
                  onValueChange={(v) => form.setValue("theme", v as FormValues["theme"], { shouldDirty: true, shouldValidate: true })}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ThemeMode.Light}>Light</SelectItem>
                    <SelectItem value={ThemeMode.Dark}>Dark</SelectItem>
                    <SelectItem value={ThemeMode.System}>System</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Density</Label>
                <Select
                  value={form.watch("density")}
                  onValueChange={(v) => form.setValue("density", v as FormValues["density"], { shouldDirty: true, shouldValidate: true })}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="comfortable">Comfortable</SelectItem>
                    <SelectItem value="compact">Compact</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Language</Label>
                <Select
                  value={form.watch("language")}
                  onValueChange={(v) => form.setValue("language", v, { shouldDirty: true, shouldValidate: true })}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {languages.map((l) => (
                      <SelectItem key={l.value} value={l.value}>{l.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Week starts on</Label>
                <Select
                  value={form.watch("weekStartsOn")}
                  onValueChange={(v) => form.setValue("weekStartsOn", v as FormValues["weekStartsOn"], { shouldDirty: true, shouldValidate: true })}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="sunday">Sunday</SelectItem>
                    <SelectItem value="monday">Monday</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}
        </FormShell>
      )}
    </PageState>
  );
}
