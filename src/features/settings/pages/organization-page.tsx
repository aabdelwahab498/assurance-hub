import { useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { FormShell, PageState } from "@/shared/components";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { patterns } from "@/shared/utils/validation";
import { Permission } from "@/shared/enums";
import { organizationService } from "@/services/platform-settings";
import { organizationQuery } from "../queries";

const schema = z.object({
  name: z.string().min(2, "Organization name is required").max(120),
  slug: z.string().regex(patterns.slug, "Use lowercase letters, numbers and dashes"),
  supportEmail: z.string().regex(patterns.email, "Enter a valid email address"),
  website: z.string().regex(patterns.url, "Enter a valid URL"),
  timezone: z.string().min(1),
  region: z.string().min(1),
  description: z.string().max(500).default(""),
});
type FormValues = z.infer<typeof schema>;

export function OrganizationPage() {
  const query = useQuery(organizationQuery());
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
          successMessage="Organization profile updated"
          onSubmit={async (values) => {
            const updated = await organizationService.update(values);
            queryClient.setQueryData(organizationQuery().queryKey, updated);
          }}
        >
          {(form) => (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="org-name">Organization name</Label>
                <Input id="org-name" {...form.register("name")} />
                {form.formState.errors.name && (
                  <p className="text-xs text-critical">{form.formState.errors.name.message}</p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="org-slug">Slug</Label>
                <Input id="org-slug" {...form.register("slug")} />
                {form.formState.errors.slug && (
                  <p className="text-xs text-critical">{form.formState.errors.slug.message}</p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="org-email">Support email</Label>
                <Input id="org-email" {...form.register("supportEmail")} />
                {form.formState.errors.supportEmail && (
                  <p className="text-xs text-critical">{form.formState.errors.supportEmail.message}</p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="org-website">Website</Label>
                <Input id="org-website" {...form.register("website")} />
                {form.formState.errors.website && (
                  <p className="text-xs text-critical">{form.formState.errors.website.message}</p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="org-timezone">Timezone</Label>
                <Input id="org-timezone" {...form.register("timezone")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="org-region">Region</Label>
                <Input id="org-region" {...form.register("region")} />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="org-description">Description</Label>
                <Textarea id="org-description" rows={3} {...form.register("description")} />
              </div>
            </div>
          )}
        </FormShell>
      )}
    </PageState>
  );
}
