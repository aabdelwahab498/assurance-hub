import { useQuery } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import { PageState } from "@/shared/components";
import { CheckStatusBadge } from "@/shared/components/release";
import { performanceBudgetsQuery, webVitalsQuery } from "../queries";
import { CriteriaPage } from "./criteria-page";

function PerformanceHeader({ assessmentId }: { assessmentId: string }) {
  const vitals = useQuery({ ...webVitalsQuery(assessmentId), enabled: Boolean(assessmentId) });
  const budgets = useQuery({ ...performanceBudgetsQuery(assessmentId), enabled: Boolean(assessmentId) });

  return (
    <PageState
      isLoading={vitals.isLoading || budgets.isLoading}
      isError={vitals.isError || budgets.isError}
      error={vitals.error ?? budgets.error}
      onRetry={() => {
        vitals.refetch();
        budgets.refetch();
      }}
      skeleton="spinner"
    >
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <section className="panel">
          <header className="flex items-center justify-between border-b border-border px-4 py-2.5">
            <h3 className="text-sm font-semibold">Core Web Vitals</h3>
            <span className="font-mono text-[10px] text-muted-foreground">field + lab</span>
          </header>
          <ul className="divide-y divide-border">
            {(vitals.data ?? []).map((v) => (
              <li key={v.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                <div className="min-w-0">
                  <p className="text-[13px] font-medium">
                    <span className="font-mono">{v.metric}</span> · {v.label}
                  </p>
                  <p className="truncate text-[11px] text-muted-foreground">{v.page}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span
                    className={cn(
                      "font-mono text-sm tabular-nums",
                      v.status === "pass" ? "text-success" : v.status === "warn" ? "text-medium" : "text-critical",
                    )}
                  >
                    {v.value}
                    {v.unit === "score" ? "" : v.unit}
                  </span>
                  <span className="font-mono text-[10px] text-muted-foreground">
                    budget {v.budget}
                    {v.unit === "score" ? "" : v.unit}
                  </span>
                  <CheckStatusBadge status={v.status} />
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="panel">
          <header className="border-b border-border px-4 py-2.5">
            <h3 className="text-sm font-semibold">Performance budgets</h3>
          </header>
          <ul className="divide-y divide-border">
            {(budgets.data ?? []).map((b) => {
              const percent = Math.min(100, Math.round((b.value / b.budget) * 100));
              const over = b.value > b.budget;
              return (
                <li key={b.id} className="px-4 py-2.5">
                  <div className="flex items-center justify-between text-[13px]">
                    <span className="font-medium">{b.label}</span>
                    <span className={cn("font-mono tabular-nums", over ? "text-critical" : "text-success")}>
                      {b.value}
                      {b.unit} / {b.budget}
                      {b.unit}
                    </span>
                  </div>
                  <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className={cn("h-full rounded-full", over ? "bg-critical" : "bg-success")}
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </PageState>
  );
}

export function PerformancePage() {
  return (
    <CriteriaPage
      family="performance"
      title="Performance Readiness"
      description="Core Web Vitals, performance budgets and load characteristics validated against release thresholds."
      extra={(assessmentId) => <PerformanceHeader assessmentId={assessmentId} />}
    />
  );
}
