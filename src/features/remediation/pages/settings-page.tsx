import { useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { FormShell, PageHeader, PageState } from "@/shared/components";
import { remediationSettingsService } from "@/services/remediation";
import { remediationSettingsQuery } from "../queries";

const schema = z.object({
  aiPolicies: z.object({
    autoGenerateFixes: z.boolean(),
    autoExplain: z.boolean(),
    minConfidenceToSuggest: z.number().min(0).max(100),
    model: z.string().min(1),
    allowAutoFixCategories: z.array(z.string()),
  }),
  remediationPolicies: z.object({
    requireVerification: z.boolean(),
    requireRegressionCheck: z.boolean(),
    slaHoursCritical: z.number().min(1),
    slaHoursHigh: z.number().min(1),
    defaultOwner: z.string().min(1),
  }),
  riskThresholds: z.object({
    block: z.number().min(0).max(100),
    review: z.number().min(0).max(100),
    warn: z.number().min(0).max(100),
  }),
  approvalRules: z.object({
    minApprovers: z.number().min(1).max(10),
    securityApprovalRequired: z.boolean(),
    approverRoles: z.array(z.string()),
  }),
  reviewPolicies: z.object({
    reviewWindowHours: z.number().min(1),
    allowSelfApproval: z.boolean(),
    escalateAfterHours: z.number().min(1),
  }),
});
type FormValues = z.infer<typeof schema>;

function SectionCard({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className="panel space-y-4 p-4">
      <div>
        <h2 className="text-sm font-semibold text-foreground">{title}</h2>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
      <div className="space-y-4">{children}</div>
    </section>
  );
}

function SwitchField({
  label,
  help,
  checked,
  onChange,
}: {
  label: string;
  help?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-md border border-border p-3">
      <div className="min-w-0">
        <p className="text-xs font-medium text-foreground">{label}</p>
        {help && <p className="mt-0.5 text-[11px] text-muted-foreground">{help}</p>}
      </div>
      <Switch checked={checked} onCheckedChange={onChange} />
    </div>
  );
}

function SliderField({
  label,
  help,
  value,
  onChange,
  max = 100,
}: {
  label: string;
  help?: string;
  value: number;
  onChange: (v: number) => void;
  max?: number;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <Label className="text-xs">{label}</Label>
        <span className="font-mono text-xs text-muted-foreground">{value}</span>
      </div>
      <Slider value={[value]} max={max} step={1} onValueChange={([v]) => onChange(v)} />
      {help && <p className="text-[11px] text-muted-foreground">{help}</p>}
    </div>
  );
}

export function SettingsPage() {
  const query = useQuery(remediationSettingsQuery());
  const qc = useQueryClient();

  return (
    <div className="space-y-4">
      <PageHeader
        title="Remediation Settings"
        description="AI policies, remediation rules, risk thresholds, approvals and review governance."
      />

      <PageState
        isLoading={query.isLoading}
        isError={query.isError}
        error={query.error}
        onRetry={() => query.refetch()}
        isEmpty={!query.data}
        skeleton="spinner"
      >
        {query.data && (
          <FormShell<FormValues>
            schema={schema}
            defaultValues={query.data}
            successMessage="Remediation settings updated"
            onSubmit={async (values) => {
              const updated = await remediationSettingsService.update(values);
              qc.setQueryData(remediationSettingsQuery().queryKey, updated);
            }}
          >
            {(form) => {
              const v = form.watch();
              const set = <T,>(path: string, value: T) =>
                form.setValue(path as never, value as never, { shouldDirty: true, shouldValidate: true });
              return (
                <div className="grid gap-4 xl:grid-cols-2">
                  <SectionCard
                    title="AI policies"
                    description="Controls the automated fix generation and explanation model behaviour."
                  >
                    <SwitchField
                      label="Auto-generate fixes"
                      help="Let the AI propose fixes automatically for high-confidence findings."
                      checked={v.aiPolicies.autoGenerateFixes}
                      onChange={(c) => set("aiPolicies.autoGenerateFixes", c)}
                    />
                    <SwitchField
                      label="Auto-explain findings"
                      help="Generate a plain-language explanation as soon as a finding is detected."
                      checked={v.aiPolicies.autoExplain}
                      onChange={(c) => set("aiPolicies.autoExplain", c)}
                    />
                    <SliderField
                      label="Minimum confidence to suggest"
                      help="Fixes below this confidence score are hidden from auto-suggestions."
                      value={v.aiPolicies.minConfidenceToSuggest}
                      onChange={(n) => set("aiPolicies.minConfidenceToSuggest", n)}
                    />
                    <div className="space-y-1.5">
                      <Label className="text-xs">Model</Label>
                      <Input
                        value={v.aiPolicies.model}
                        onChange={(e) => set("aiPolicies.model", e.target.value)}
                        className="h-9 text-xs"
                      />
                      <p className="text-[11px] text-muted-foreground">
                        Identifier of the remediation model used for fix generation and explanations.
                      </p>
                    </div>
                  </SectionCard>

                  <SectionCard
                    title="Remediation policies"
                    description="Verification requirements and service-level targets by severity."
                  >
                    <SwitchField
                      label="Require verification"
                      help="Every applied fix must pass a verification run before closing."
                      checked={v.remediationPolicies.requireVerification}
                      onChange={(c) => set("remediationPolicies.requireVerification", c)}
                    />
                    <SwitchField
                      label="Require regression check"
                      help="Run regression analysis before a fix can be accepted."
                      checked={v.remediationPolicies.requireRegressionCheck}
                      onChange={(c) => set("remediationPolicies.requireRegressionCheck", c)}
                    />
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <Label className="text-xs">SLA — critical (hrs)</Label>
                        <Input
                          type="number"
                          min={1}
                          value={v.remediationPolicies.slaHoursCritical}
                          onChange={(e) => set("remediationPolicies.slaHoursCritical", Number(e.target.value))}
                          className="h-9 text-xs"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs">SLA — high (hrs)</Label>
                        <Input
                          type="number"
                          min={1}
                          value={v.remediationPolicies.slaHoursHigh}
                          onChange={(e) => set("remediationPolicies.slaHoursHigh", Number(e.target.value))}
                          className="h-9 text-xs"
                        />
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Default owner</Label>
                      <Input
                        value={v.remediationPolicies.defaultOwner}
                        onChange={(e) => set("remediationPolicies.defaultOwner", e.target.value)}
                        className="h-9 text-xs"
                      />
                    </div>
                  </SectionCard>

                  <SectionCard
                    title="Risk thresholds"
                    description="Overall risk score thresholds that gate, warn or flag a finding for review."
                  >
                    <SliderField
                      label="Block threshold"
                      help="Findings at or above this risk score are blocked from auto-fix."
                      value={v.riskThresholds.block}
                      onChange={(n) => set("riskThresholds.block", n)}
                    />
                    <SliderField
                      label="Review threshold"
                      help="Findings at or above this risk score require manual review."
                      value={v.riskThresholds.review}
                      onChange={(n) => set("riskThresholds.review", n)}
                    />
                    <SliderField
                      label="Warn threshold"
                      help="Findings at or above this risk score are flagged with a warning."
                      value={v.riskThresholds.warn}
                      onChange={(n) => set("riskThresholds.warn", n)}
                    />
                  </SectionCard>

                  <SectionCard
                    title="Approval rules"
                    description="Who must sign off before a fix proposal can be applied."
                  >
                    <div className="space-y-1.5">
                      <Label className="text-xs">Minimum approvers</Label>
                      <Input
                        type="number"
                        min={1}
                        max={10}
                        value={v.approvalRules.minApprovers}
                        onChange={(e) => set("approvalRules.minApprovers", Number(e.target.value))}
                        className="h-9 text-xs"
                      />
                    </div>
                    <SwitchField
                      label="Security approval required"
                      help="A security engineer must approve fixes touching security-sensitive findings."
                      checked={v.approvalRules.securityApprovalRequired}
                      onChange={(c) => set("approvalRules.securityApprovalRequired", c)}
                    />
                    <div className="space-y-1.5">
                      <Label className="text-xs">Approver roles</Label>
                      <Input
                        value={v.approvalRules.approverRoles.join(", ")}
                        onChange={(e) =>
                          set(
                            "approvalRules.approverRoles",
                            e.target.value.split(",").map((s) => s.trim()).filter(Boolean),
                          )
                        }
                        className="h-9 text-xs"
                      />
                      <p className="text-[11px] text-muted-foreground">Comma-separated list of eligible roles.</p>
                    </div>
                  </SectionCard>

                  <SectionCard
                    title="Review policies"
                    description="Timing rules for how long reviews may take before escalation."
                  >
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <Label className="text-xs">Review window (hrs)</Label>
                        <Input
                          type="number"
                          min={1}
                          value={v.reviewPolicies.reviewWindowHours}
                          onChange={(e) => set("reviewPolicies.reviewWindowHours", Number(e.target.value))}
                          className="h-9 text-xs"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs">Escalate after (hrs)</Label>
                        <Input
                          type="number"
                          min={1}
                          value={v.reviewPolicies.escalateAfterHours}
                          onChange={(e) => set("reviewPolicies.escalateAfterHours", Number(e.target.value))}
                          className="h-9 text-xs"
                        />
                      </div>
                    </div>
                    <SwitchField
                      label="Allow self-approval"
                      help="Permit the author of a fix to also approve it."
                      checked={v.reviewPolicies.allowSelfApproval}
                      onChange={(c) => set("reviewPolicies.allowSelfApproval", c)}
                    />
                  </SectionCard>
                </div>
              );
            }}
          </FormShell>
        )}
      </PageState>
    </div>
  );
}
