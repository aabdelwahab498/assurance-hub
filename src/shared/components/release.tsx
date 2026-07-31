/**
 * Release Readiness shared components.
 *
 * Presentational only — every value is supplied by a typed service contract.
 * Colors resolve through `toneStyles`; no hardcoded palettes.
 */
import type { ReactNode } from "react";
import {
  AlertTriangle,
  BadgeCheck,
  Ban,
  CheckCircle2,
  CircleDashed,
  Clock,
  Loader2,
  MinusCircle,
  QrCode,
  ShieldAlert,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { toneStyles, type TokenTone } from "@/shared/utils/mappings";
import { formatDate, formatDateTime, formatDuration, relativeTime, titleCase } from "@/shared/utils/format";
import { ToneBadge } from "./badges";
import { EmptyState } from "./states";
import type {
  ApprovalRecord,
  BlockingIssue,
  CheckStatus,
  DeploymentChecklistItem,
  DimensionScore,
  GateStatus,
  PipelineStage,
  PipelineStageStatus,
  QualityGate,
  ReadinessScore,
  ReleaseAssessment,
  ReleaseCertificate,
  ReleaseHistoryEntry,
  RiskHeatmapCell,
} from "@/services/release/types";

/* ------------------------------------------------------------------ tones */

export const gateStatusTone: Record<GateStatus, TokenTone> = {
  passed: "success",
  warning: "medium",
  failed: "critical",
  pending: "muted",
  skipped: "muted",
  overridden: "info",
};

export const stageStatusTone: Record<PipelineStageStatus, TokenTone> = {
  pending: "muted",
  running: "info",
  passed: "success",
  warning: "medium",
  failed: "critical",
  blocked: "critical",
  skipped: "muted",
};

export const checkStatusTone: Record<CheckStatus, TokenTone> = {
  pass: "success",
  warn: "medium",
  fail: "critical",
  "not-applicable": "muted",
  pending: "muted",
};

export function CheckStatusBadge({ status, className }: { status: CheckStatus; className?: string }) {
  return (
    <ToneBadge tone={checkStatusTone[status]} className={className}>
      {status === "not-applicable" ? "N/A" : status}
    </ToneBadge>
  );
}

const stageIcon: Record<PipelineStageStatus, ReactNode> = {
  pending: <CircleDashed className="size-3.5" />,
  running: <Loader2 className="size-3.5 animate-spin" />,
  passed: <CheckCircle2 className="size-3.5" />,
  warning: <AlertTriangle className="size-3.5" />,
  failed: <Ban className="size-3.5" />,
  blocked: <ShieldAlert className="size-3.5" />,
  skipped: <MinusCircle className="size-3.5" />,
};

/* --------------------------------------------------------- readiness gauge */

export function ReadinessGauge({
  value,
  threshold,
  verdict,
  size = 180,
  className,
}: {
  value: number;
  threshold?: number;
  verdict?: ReadinessScore["verdict"];
  size?: number;
  className?: string;
}) {
  const clamped = Math.max(0, Math.min(100, value));
  const stroke = Math.round(size / 12);
  const radius = (size - stroke) / 2;
  const circumference = Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;
  const tone: TokenTone = clamped >= (threshold ?? 85) ? "success" : clamped >= (threshold ?? 85) - 10 ? "medium" : "critical";

  return (
    <div className={cn("flex flex-col items-center", className)}>
      <svg width={size} height={size / 2 + stroke} role="img" aria-label={`Readiness ${clamped}%`}>
        <g transform={`translate(${size / 2}, ${size / 2})`}>
          <path
            d={`M ${-radius} 0 A ${radius} ${radius} 0 0 1 ${radius} 0`}
            fill="none"
            strokeWidth={stroke}
            strokeLinecap="round"
            className="stroke-border"
          />
          <path
            d={`M ${-radius} 0 A ${radius} ${radius} 0 0 1 ${radius} 0`}
            fill="none"
            strokeWidth={stroke}
            strokeLinecap="round"
            stroke="currentColor"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className={cn("transition-[stroke-dashoffset] duration-700", toneStyles[tone].text)}
          />
        </g>
      </svg>
      <div className="-mt-9 text-center">
        <p className={cn("text-4xl font-semibold tabular-nums", toneStyles[tone].text)}>{Math.round(clamped)}</p>
        <p className="text-[11px] uppercase tracking-[0.16em] text-muted-foreground">Readiness score</p>
        {verdict && (
          <ToneBadge tone={tone} className="mt-2">
            {verdict.replace("-", " ")}
          </ToneBadge>
        )}
        {threshold !== undefined && (
          <p className="mt-1.5 font-mono text-[10px] text-muted-foreground">threshold {threshold}</p>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------- release score card */

export function ReleaseScoreCard({
  label,
  score,
  threshold,
  delta,
  weight,
  icon,
  className,
}: {
  label: string;
  score: number;
  threshold?: number;
  delta?: number;
  weight?: number;
  icon?: ReactNode;
  className?: string;
}) {
  const tone: TokenTone = threshold === undefined ? "primary" : score >= threshold ? "success" : score >= threshold - 8 ? "medium" : "critical";
  return (
    <div className={cn("panel p-4", className)}>
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium text-muted-foreground">{label}</p>
        <span className={toneStyles[tone].text}>{icon}</span>
      </div>
      <p className={cn("mt-2 text-2xl font-semibold tabular-nums", toneStyles[tone].text)}>{score}</p>
      <Progress value={score} className="mt-2 h-1" />
      <div className="mt-2 flex items-center justify-between font-mono text-[10px] text-muted-foreground">
        {threshold !== undefined && <span>min {threshold}</span>}
        {weight !== undefined && <span>weight {weight}%</span>}
        {delta !== undefined && (
          <span className={delta >= 0 ? "text-success" : "text-critical"}>
            {delta >= 0 ? "+" : ""}
            {delta}
          </span>
        )}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------- score breakdown */

export function ScoreBreakdown({
  dimensions,
  className,
}: {
  dimensions: DimensionScore[];
  className?: string;
}) {
  return (
    <div className={cn("panel divide-y divide-border", className)}>
      <div className="flex items-center justify-between px-4 py-3">
        <h3 className="text-sm font-semibold">Score breakdown</h3>
        <span className="font-mono text-[10px] text-muted-foreground">weighted contribution</span>
      </div>
      {dimensions.map((d) => {
        const tone: TokenTone = d.passing ? "success" : d.score >= d.threshold - 8 ? "medium" : "critical";
        return (
          <div key={d.dimension} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-2.5">
            <div className="min-w-0">
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-[13px] font-medium">{d.label}</p>
                <span className={cn("font-mono text-xs tabular-nums", toneStyles[tone].text)}>{d.score}</span>
              </div>
              <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className={cn("h-full rounded-full", toneStyles[tone].text.replace("text-", "bg-"))}
                  style={{ width: `${d.score}%` }}
                />
              </div>
            </div>
            <div className="text-right font-mono text-[10px] text-muted-foreground">
              <p>w {d.weight}%</p>
              <p>+{d.contribution}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------- quality gate card */

export function QualityGateCard({
  gate,
  onOverride,
  onRevalidate,
  className,
}: {
  gate: QualityGate;
  onOverride?: (gate: QualityGate) => void;
  onRevalidate?: (gate: QualityGate) => void;
  className?: string;
}) {
  const tone = gateStatusTone[gate.status];
  return (
    <article className={cn("panel flex flex-col gap-3 p-4", className)}>
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="truncate text-sm font-semibold">{gate.name}</h3>
            <ToneBadge tone={tone}>{gate.status}</ToneBadge>
            {gate.blocking && <ToneBadge tone="critical">blocking</ToneBadge>}
          </div>
          <p className="mt-1 text-xs capitalize text-muted-foreground">
            {gate.dimension.replace("-", " ")} · updated {relativeTime(gate.updatedAt)}
          </p>
        </div>
        <div className="text-right">
          <p className={cn("text-xl font-semibold tabular-nums", toneStyles[tone].text)}>{gate.score}</p>
          <p className="font-mono text-[10px] text-muted-foreground">min {gate.threshold}</p>
        </div>
      </header>

      <Progress value={gate.score} className="h-1" />

      <dl className="grid gap-2 text-xs sm:grid-cols-2">
        <div>
          <dt className="text-[10px] uppercase tracking-wide text-muted-foreground">Recommendation</dt>
          <dd className="mt-0.5 text-foreground">{gate.recommendation}</dd>
        </div>
        <div>
          <dt className="text-[10px] uppercase tracking-wide text-muted-foreground">Required action</dt>
          <dd className="mt-0.5 text-foreground">{gate.requiredAction}</dd>
        </div>
        <div>
          <dt className="text-[10px] uppercase tracking-wide text-muted-foreground">Override policy</dt>
          <dd className="mt-0.5 text-muted-foreground">{gate.overridePolicy}</dd>
        </div>
        <div>
          <dt className="text-[10px] uppercase tracking-wide text-muted-foreground">Weight</dt>
          <dd className="mt-0.5 font-mono text-muted-foreground">{gate.weight}% of readiness</dd>
        </div>
      </dl>

      {gate.overriddenBy && (
        <p className="rounded-md border border-info/30 bg-info/10 px-2.5 py-1.5 text-xs text-info">
          Overridden by {gate.overriddenBy}
        </p>
      )}

      <footer className="flex gap-2">
        <Button size="sm" variant="outline" onClick={() => onRevalidate?.(gate)}>
          Re-validate
        </Button>
        <Button
          size="sm"
          variant="ghost"
          disabled={gate.overridePolicy.toLowerCase().includes("no override")}
          onClick={() => onOverride?.(gate)}
        >
          Request override
        </Button>
      </footer>
    </article>
  );
}

/* ---------------------------------------------------------- pipeline viewer */

export function PipelineViewer({
  stages,
  activeStageId,
  onSelect,
  className,
}: {
  stages: PipelineStage[];
  activeStageId?: string;
  onSelect?: (stage: PipelineStage) => void;
  className?: string;
}) {
  return (
    <ol className={cn("space-y-0", className)}>
      {stages.map((stage, index) => {
        const tone = stageStatusTone[stage.status];
        const percent = stage.checksTotal ? Math.round((stage.checksPassed / stage.checksTotal) * 100) : 0;
        return (
          <li key={stage.id}>
            <button
              type="button"
              onClick={() => onSelect?.(stage)}
              className={cn(
                "grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-md border px-3 py-2.5 text-left transition-colors",
                activeStageId === stage.id
                  ? "border-ring/50 bg-accent"
                  : "border-transparent hover:bg-accent/50",
              )}
            >
              <span
                className={cn(
                  "grid size-7 place-items-center rounded-full border",
                  toneStyles[tone].border,
                  toneStyles[tone].bg,
                  toneStyles[tone].text,
                )}
              >
                {stageIcon[stage.status]}
              </span>
              <span className="min-w-0">
                <span className="flex items-center gap-2">
                  <span className="truncate text-[13px] font-medium">
                    {stage.order}. {stage.label}
                  </span>
                  <ToneBadge tone={tone}>{stage.status}</ToneBadge>
                </span>
                <span className="mt-0.5 block truncate text-xs text-muted-foreground">{stage.description}</span>
                <span className="mt-1.5 block h-1 w-full overflow-hidden rounded-full bg-muted">
                  <span
                    className={cn("block h-full rounded-full", toneStyles[tone].text.replace("text-", "bg-"))}
                    style={{ width: `${percent}%` }}
                  />
                </span>
              </span>
              <span className="text-right font-mono text-[10px] text-muted-foreground">
                <span className="block">
                  {stage.checksPassed}/{stage.checksTotal}
                </span>
                <span className="block">{stage.durationMs ? formatDuration(stage.durationMs) : "—"}</span>
                <span className="block">{stage.owner}</span>
              </span>
            </button>
            {index < stages.length - 1 && <span className="ml-[26px] block h-3 w-px bg-border" aria-hidden />}
          </li>
        );
      })}
    </ol>
  );
}

/* --------------------------------------------------------- approval timeline */

export function ApprovalTimeline({
  approvals,
  onDecide,
  className,
}: {
  approvals: ApprovalRecord[];
  onDecide?: (approval: ApprovalRecord, decision: "approved" | "rejected") => void;
  className?: string;
}) {
  const tone = (status: ApprovalRecord["status"]): TokenTone =>
    status === "approved" ? "success" : status === "rejected" ? "critical" : status === "pending" ? "medium" : "muted";

  return (
    <ol className={cn("relative space-y-4 pl-6", className)}>
      <span className="absolute left-[9px] top-2 bottom-2 w-px bg-border" aria-hidden />
      {approvals.map((approval) => (
        <li key={approval.id} className="relative">
          <span
            className={cn(
              "absolute -left-6 top-1 grid size-[18px] place-items-center rounded-full border bg-background",
              toneStyles[tone(approval.status)].border,
              toneStyles[tone(approval.status)].text,
            )}
          >
            {approval.status === "approved" ? (
              <BadgeCheck className="size-3" />
            ) : approval.status === "pending" ? (
              <Clock className="size-3" />
            ) : (
              <CircleDashed className="size-3" />
            )}
          </span>
          <div className="panel p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[13px] font-medium">{approval.role}</p>
                <p className="text-xs text-muted-foreground">{approval.approver}</p>
              </div>
              <div className="flex items-center gap-2">
                {approval.required && <ToneBadge tone="muted">required</ToneBadge>}
                <ToneBadge tone={tone(approval.status)}>{titleCase(approval.status)}</ToneBadge>
              </div>
            </div>
            {approval.comment && <p className="mt-2 text-xs text-muted-foreground">{approval.comment}</p>}
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              <p className="font-mono text-[10px] text-muted-foreground">
                {approval.decidedAt ? formatDateTime(approval.decidedAt) : "awaiting decision"}
                {approval.signature ? ` · ${approval.signature}` : ""}
              </p>
              {approval.status === "pending" && (
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => onDecide?.(approval, "rejected")}>
                    Reject
                  </Button>
                  <Button size="sm" onClick={() => onDecide?.(approval, "approved")}>
                    Approve &amp; sign
                  </Button>
                </div>
              )}
            </div>
          </div>
        </li>
      ))}
    </ol>
  );
}

/* -------------------------------------------------------- certificate viewer */

export function CertificateViewer({
  certificate,
  actions,
  className,
}: {
  certificate: ReleaseCertificate;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <article className={cn("panel overflow-hidden", className)}>
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-border bg-muted/40 px-6 py-5">
        <div>
          <p className="text-[10px] uppercase tracking-[0.22em] text-muted-foreground">
            Release Readiness Certificate
          </p>
          <h2 className="mt-1 text-lg font-semibold">{certificate.projectName}</h2>
          <p className="font-mono text-xs text-muted-foreground">
            {certificate.certificateNumber} · v{certificate.version} · {certificate.environment}
          </p>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right">
            <p className="text-3xl font-semibold tabular-nums text-success">{certificate.overallScore}</p>
            <p className="font-mono text-[10px] text-muted-foreground">overall score</p>
          </div>
          <div className="grid size-20 place-items-center rounded-md border border-dashed border-border bg-background text-muted-foreground">
            <QrCode className="size-8" />
          </div>
        </div>
      </header>

      <div className="grid gap-6 px-6 py-5 lg:grid-cols-2">
        <section>
          <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Quality scores</h3>
          <dl className="mt-2 space-y-1.5">
            {certificate.scores.map((s) => (
              <div key={s.dimension} className="flex items-center justify-between text-[13px]">
                <dt className="text-muted-foreground">{s.label}</dt>
                <dd className={cn("font-mono tabular-nums", s.passing ? "text-success" : "text-critical")}>
                  {s.score}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <section>
          <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Compliance status</h3>
          <dl className="mt-2 space-y-1.5">
            {certificate.complianceStatus.map((f) => (
              <div key={f.id} className="flex items-center justify-between text-[13px]">
                <dt className="text-muted-foreground">
                  {f.name} <span className="font-mono text-[10px]">{f.version}</span>
                </dt>
                <dd className="flex items-center gap-2">
                  <span className="font-mono tabular-nums">{f.score}</span>
                  <CheckStatusBadge status={f.status} />
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="lg:col-span-2">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Approval chain</h3>
          <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {certificate.approvals.map((a) => (
              <div key={a.id} className="rounded-md border border-border px-3 py-2">
                <p className="text-[13px] font-medium">{a.role}</p>
                <p className="text-xs text-muted-foreground">{a.approver}</p>
                <p className="mt-1 font-mono text-[10px] text-muted-foreground">
                  {a.decidedAt ? formatDate(a.decidedAt) : "pending"}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>

      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-6 py-4">
        <div className="min-w-0">
          <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Digital signature</p>
          <p className="truncate font-mono text-xs text-muted-foreground">{certificate.signaturePlaceholder}</p>
          <p className="mt-1 truncate font-mono text-[10px] text-muted-foreground">{certificate.qrPayload}</p>
        </div>
        {actions}
      </footer>
    </article>
  );
}

/* ------------------------------------------------------- deployment checklist */

export function DeploymentChecklist({
  items,
  onToggle,
  className,
}: {
  items: DeploymentChecklistItem[];
  onToggle?: (item: DeploymentChecklistItem, checked: boolean) => void;
  className?: string;
}) {
  const categories = [...new Set(items.map((i) => i.category))];
  if (!items.length) {
    return <EmptyState title="No checklist items" description="Deployment checklist has not been generated yet." />;
  }
  return (
    <div className={cn("grid gap-3 lg:grid-cols-2", className)}>
      {categories.map((category) => (
        <section key={category} className="panel">
          <header className="border-b border-border px-4 py-2.5">
            <h3 className="text-sm font-semibold">{category}</h3>
          </header>
          <ul className="divide-y divide-border">
            {items
              .filter((i) => i.category === category)
              .map((item) => (
                <li key={item.id} className="flex items-start gap-3 px-4 py-2.5">
                  <Checkbox
                    checked={item.status === "pass"}
                    onCheckedChange={(checked) => onToggle?.(item, Boolean(checked))}
                    className="mt-0.5"
                    aria-label={item.label}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-[13px] font-medium">{item.label}</p>
                      {item.required && <ToneBadge tone="muted">required</ToneBadge>}
                      <CheckStatusBadge status={item.status} />
                    </div>
                    <p className="mt-0.5 text-xs text-muted-foreground">{item.description}</p>
                    <p className="mt-1 font-mono text-[10px] text-muted-foreground">
                      {item.owner} · {relativeTime(item.updatedAt)}
                    </p>
                  </div>
                </li>
              ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

/* -------------------------------------------------------------- risk heatmap */

const riskCellTone: Record<string, TokenTone> = {
  critical: "critical",
  high: "high",
  moderate: "medium",
  low: "low",
  negligible: "success",
};

export function RiskHeatmap({ cells, className }: { cells: RiskHeatmapCell[]; className?: string }) {
  const likelihoods = [5, 4, 3, 2, 1];
  return (
    <div className={cn("panel p-4", className)}>
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold">Risk heatmap</h3>
        <span className="font-mono text-[10px] text-muted-foreground">likelihood × business impact</span>
      </div>
      <div className="mt-3 grid grid-cols-[auto_repeat(5,minmax(0,1fr))] gap-1">
        {likelihoods.map((likelihood) => (
          <div key={likelihood} className="contents">
            <span className="grid place-items-center pr-1 font-mono text-[10px] text-muted-foreground">
              L{likelihood}
            </span>
            {[1, 2, 3, 4, 5].map((impact) => {
              const cell = cells.find((c) => c.likelihood === likelihood && c.impact === impact);
              const tone = riskCellTone[cell?.level ?? "negligible"];
              return (
                <div
                  key={impact}
                  className={cn(
                    "grid aspect-square place-items-center rounded-md border text-sm font-semibold tabular-nums",
                    toneStyles[tone].border,
                    toneStyles[tone].bg,
                    cell?.count ? toneStyles[tone].text : "text-muted-foreground/40",
                  )}
                  title={`Likelihood ${likelihood} · Impact ${impact} · ${cell?.count ?? 0} risks`}
                >
                  {cell?.count ?? 0}
                </div>
              );
            })}
          </div>
        ))}
        <span />
        {[1, 2, 3, 4, 5].map((impact) => (
          <span key={impact} className="grid place-items-center pt-1 font-mono text-[10px] text-muted-foreground">
            I{impact}
          </span>
        ))}
      </div>
    </div>
  );
}

/* -------------------------------------------------------- blocking issues */

export function BlockingIssuesPanel({
  issues,
  className,
}: {
  issues: BlockingIssue[];
  className?: string;
}) {
  return (
    <section className={cn("panel", className)}>
      <header className="flex items-center justify-between border-b border-border px-4 py-3">
        <h3 className="text-sm font-semibold">Blocking issues</h3>
        <ToneBadge tone={issues.length ? "critical" : "success"}>{issues.length} open</ToneBadge>
      </header>
      {issues.length === 0 ? (
        <EmptyState title="No blocking issues" description="Every blocking gate is currently satisfied." />
      ) : (
        <ul className="divide-y divide-border">
          {issues.map((issue) => (
            <li key={issue.id} className="flex items-start gap-3 px-4 py-3">
              <ShieldAlert
                className={cn(
                  "mt-0.5 size-4 shrink-0",
                  issue.severity === "critical" ? "text-critical" : "text-high",
                )}
              />
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-medium">{issue.title}</p>
                <p className="mt-0.5 text-xs capitalize text-muted-foreground">
                  {issue.dimension.replace("-", " ")} · {issue.owner} · {relativeTime(issue.detectedAt)}
                </p>
              </div>
              <ToneBadge tone={issue.severity === "critical" ? "critical" : "high"}>{issue.severity}</ToneBadge>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/* -------------------------------------------------------------- summary */

export function ReleaseSummary({
  assessment,
  score,
  className,
}: {
  assessment: ReleaseAssessment;
  score?: ReadinessScore;
  className?: string;
}) {
  const rows: { label: string; value: string }[] = [
    { label: "Project", value: assessment.projectName },
    { label: "Version", value: assessment.version },
    { label: "Application type", value: titleCase(assessment.applicationType.replace("-", " ")) },
    { label: "Environment", value: titleCase(assessment.environment) },
    { label: "Repository", value: assessment.repository },
    { label: "Branch", value: assessment.branch },
    { label: "Production URL", value: assessment.productionUrl },
    { label: "Deployment target", value: assessment.deploymentTarget },
    { label: "Owner", value: assessment.owner },
    { label: "Target date", value: formatDate(assessment.targetDate) },
  ];
  return (
    <section className={cn("panel", className)}>
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
        <div>
          <h3 className="text-sm font-semibold">{assessment.name}</h3>
          <p className="mt-0.5 font-mono text-[10px] text-muted-foreground">{assessment.id}</p>
        </div>
        <div className="flex items-center gap-2">
          <ToneBadge tone={assessment.status === "released" || assessment.status === "approved" ? "success" : assessment.status === "blocked" || assessment.status === "rejected" ? "critical" : "medium"}>
            {assessment.status.replace("-", " ")}
          </ToneBadge>
          {score && <ToneBadge tone="primary">{score.overall} / 100</ToneBadge>}
        </div>
      </header>
      <dl className="grid gap-x-6 gap-y-2 px-4 py-3 sm:grid-cols-2">
        {rows.map((row) => (
          <div key={row.label} className="flex items-center justify-between gap-3 text-[13px]">
            <dt className="text-muted-foreground">{row.label}</dt>
            <dd className="truncate font-medium">{row.value}</dd>
          </div>
        ))}
      </dl>
      {assessment.description && (
        <p className="border-t border-border px-4 py-3 text-xs text-muted-foreground">{assessment.description}</p>
      )}
    </section>
  );
}

/* ------------------------------------------------------- version timeline */

const kindTone: Record<ReleaseHistoryEntry["kind"], TokenTone> = {
  major: "primary",
  minor: "info",
  patch: "muted",
  hotfix: "medium",
  rollback: "critical",
};

export function VersionTimeline({
  entries,
  onSelect,
  className,
}: {
  entries: ReleaseHistoryEntry[];
  onSelect?: (entry: ReleaseHistoryEntry) => void;
  className?: string;
}) {
  return (
    <ol className={cn("relative space-y-3 pl-6", className)}>
      <span className="absolute left-[9px] top-2 bottom-2 w-px bg-border" aria-hidden />
      {entries.map((entry) => (
        <li key={entry.id} className="relative">
          <span
            className={cn(
              "absolute -left-6 top-3 size-[18px] rounded-full border-2 bg-background",
              toneStyles[kindTone[entry.kind]].border,
            )}
          />
          <button
            type="button"
            onClick={() => onSelect?.(entry)}
            className="panel w-full px-4 py-3 text-left transition-colors hover:bg-accent/40"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-mono text-sm font-semibold">v{entry.version}</span>
                <ToneBadge tone={kindTone[entry.kind]}>{entry.kind}</ToneBadge>
                <span className="text-xs text-muted-foreground">{entry.projectName}</span>
              </div>
              <span className="font-mono text-[10px] text-muted-foreground">{formatDate(entry.releasedAt)}</span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">{entry.notes}</p>
            <div className="mt-2 flex flex-wrap gap-4 font-mono text-[10px] text-muted-foreground">
              <span>readiness {entry.readinessScore}</span>
              <span>{entry.changes} changes</span>
              <span className={entry.incidents ? "text-critical" : undefined}>{entry.incidents} incidents</span>
            </div>
          </button>
        </li>
      ))}
    </ol>
  );
}
