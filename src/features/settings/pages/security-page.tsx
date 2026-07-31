import { useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { FormShell, PageState } from "@/shared/components";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Permission } from "@/shared/enums";
import { securitySettingsService } from "@/services/platform-settings";
import { securitySettingsQuery } from "../queries";

const schema = z.object({
  ssoEnforced: z.boolean(),
  mfaRequired: z.boolean(),
  passwordMinLength: z.coerce.number().int().min(8, "Minimum 8 characters").max(64),
  sessionTimeoutMinutes: z.coerce.number().int().min(5, "At least 5 minutes").max(1440),
  ipAllowlistText: z.string(),
  auditRetentionDays: z.coerce.number().int().min(30, "At least 30 days").max(3650),
});
type FormValues = z.infer<typeof schema>;

export function SecurityPage() {
  const query = useQuery(securitySettingsQuery());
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
          defaultValues={{ ...query.data, ipAllowlistText: query.data.ipAllowlist.join("\n") }}
          successMessage="Security settings updated"
          onSubmit={async (values) => {
            const updated = await securitySettingsService.update({
              ssoEnforced: values.ssoEnforced,
              mfaRequired: values.mfaRequired,
              passwordMinLength: values.passwordMinLength,
              sessionTimeoutMinutes: values.sessionTimeoutMinutes,
              auditRetentionDays: values.auditRetentionDays,
              ipAllowlist: values.ipAllowlistText
                .split("\n")
                .map((v) => v.trim())
                .filter(Boolean),
            });
            queryClient.setQueryData(securitySettingsQuery().queryKey, updated);
          }}
        >
          {(form) => (
            <div className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex items-center justify-between rounded-md border border-border p-3">
                  <div>
                    <p className="text-sm font-medium text-foreground">Enforce SSO</p>
                    <p className="text-xs text-muted-foreground">Require single sign-on for all members.</p>
                  </div>
                  <Switch
                    checked={form.watch("ssoEnforced")}
                    onCheckedChange={(v) => form.setValue("ssoEnforced", v, { shouldDirty: true })}
                  />
                </div>
                <div className="flex items-center justify-between rounded-md border border-border p-3">
                  <div>
                    <p className="text-sm font-medium text-foreground">Require MFA</p>
                    <p className="text-xs text-muted-foreground">Multi-factor authentication for all members.</p>
                  </div>
                  <Switch
                    checked={form.watch("mfaRequired")}
                    onCheckedChange={(v) => form.setValue("mfaRequired", v, { shouldDirty: true })}
                  />
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label htmlFor="password-min">Minimum password length</Label>
                  <Input id="password-min" type="number" {...form.register("passwordMinLength")} />
                  {form.formState.errors.passwordMinLength && (
                    <p className="text-xs text-critical">{form.formState.errors.passwordMinLength.message}</p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="session-timeout">Session timeout (minutes)</Label>
                  <Input id="session-timeout" type="number" {...form.register("sessionTimeoutMinutes")} />
                  {form.formState.errors.sessionTimeoutMinutes && (
                    <p className="text-xs text-critical">{form.formState.errors.sessionTimeoutMinutes.message}</p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="audit-retention">Audit retention (days)</Label>
                  <Input id="audit-retention" type="number" {...form.register("auditRetentionDays")} />
                  {form.formState.errors.auditRetentionDays && (
                    <p className="text-xs text-critical">{form.formState.errors.auditRetentionDays.message}</p>
                  )}
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ip-allowlist">IP allowlist</Label>
                <Textarea
                  id="ip-allowlist"
                  rows={4}
                  placeholder="One CIDR range or IP per line"
                  {...form.register("ipAllowlistText")}
                />
                <p className="text-xs text-muted-foreground">
                  Requests outside these ranges will be blocked. Leave empty to allow all networks.
                </p>
              </div>
            </div>
          )}
        </FormShell>
      )}
    </PageState>
  );
}
