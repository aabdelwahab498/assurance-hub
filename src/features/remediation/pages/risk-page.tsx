import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { PageHeader, PageState, PropertyPanel, Tabs, TabsContent, TabsList, TabsTrigger, ToneBadge } from "@/shared/components";
import { riskTone, toneStyles, type TokenTone } from "@/shared/utils/mappings";
import { cn } from "@/lib/utils";
import type { RiskAnalysis } from "@/services/remediation/types";
import { FindingPicker, useSelectedFinding } from "../use-selected-finding";
import { riskAnalysisQuery, riskMatrixQuery } from "../queries";

const dimensions: { key: keyof RiskAnalysis; label: string }[] = [
  { key: "business", label: "Business" },
  { key: "technical", label: "Technical" },
  { key: "security", label: "Security" },
  { key: "performance", label: "Performance" },
  { key: "seo", label: "SEO" },
  { key: "accessibility", label: "Accessibility" },
  { key: "compliance", label: "Compliance" },
];

function bucket(score: number) {
  return Math.max(1, Math.min(5, Math.ceil((score / 100) * 5)));
}

function DeepDive({ findingId }: { findingId: string | undefined }) {
  const query = useQuery(riskAnalysisQuery(findingId));
  const risk = query.data;
  return (
    <PageState
      isLoading={query.isLoading}
      isError={query.isError}
      onRetry={() => query.refetch()}
      isEmpty={!findingId || !risk}
      emptyTitle="No risk analysis available"
    >
      {risk && (
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <section className="panel p-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Overall risk</h3>
              <ToneBadge tone={riskTone[risk.level]}>{risk.level}</ToneBadge>
            </div>
            <p className="mt-2 text-3xl font-semibold tabular-nums">{risk.overall}<span className="text-sm text-muted-foreground">/100</span></p>
            <div className="mt-3 space-y-2">
              {dimensions.map((d) => {
                const value = risk[d.key] as number;
                return (
                  <div key={d.key}>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-muted-foreground">{d.label}</span>
                      <span className="font-mono tabular-nums">{value}</span>
                    </div>
                    <div className="mt-0.5 h-1.5 rounded-full bg-muted">
                      <div
                        className={cn("h-full rounded-full", toneStyles[value >= 70 ? "critical" : value >= 45 ? "medium" : "success"].bg)}
                        style={{ width: `${value}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <div className="space-y-4">
            <section className="panel p-4">
              <h3 className="mb-2 text-sm font-semibold">Business risk narrative</h3>
              <p className="text-xs leading-relaxed text-muted-foreground">{risk.narrative}</p>
            </section>
            <section className="panel p-4">
              <h3 className="mb-2 text-sm font-semibold">Likelihood × impact estimate</h3>
              <PropertyPanel
                columns={2}
                rows={[
                  { label: "Likelihood bucket", value: `L${bucket(risk.technical)}` },
                  { label: "Impact bucket", value: `I${bucket(risk.business)}` },
                  { label: "Exploitability (security)", value: `${risk.security}/100` },
                  { label: "Residual risk after fix", value: `${Math.max(0, Math.round(risk.overall * 0.3))}/100` },
                ]}
              />
            </section>
          </div>
        </div>
      )}
    </PageState>
  );
}

function PortfolioMatrix({ onSelect }: { onSelect: (id: string) => void }) {
  const query = useQuery(riskMatrixQuery());
  const rows = query.data ?? [];

  const grid = useMemo(() => {
    const map = new Map<string, RiskAnalysis[]>();
    rows.forEach((r) => {
      const l = bucket(r.technical);
      const i = bucket(r.business);
      const k = `${l}-${i}`;
      map.set(k, [...(map.get(k) ?? []), r]);
    });
    return map;
  }, [rows]);

  return (
    <PageState isLoading={query.isLoading} isError={query.isError} onRetry={() => query.refetch()} isEmpty={rows.length === 0}>
      <section className="panel p-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold">Portfolio risk matrix</h3>
          <span className="font-mono text-[10px] text-muted-foreground">likelihood × business impact</span>
        </div>
        <div className="mt-3 grid grid-cols-[auto_repeat(5,minmax(0,1fr))] gap-1.5">
          {[5, 4, 3, 2, 1].map((l) => (
            <div key={l} className="contents">
              <span className="grid place-items-center pr-1 font-mono text-[10px] text-muted-foreground">L{l}</span>
              {[1, 2, 3, 4, 5].map((i) => {
                const cell = grid.get(`${l}-${i}`) ?? [];
                const worst = cell.reduce<TokenTone>((acc, r) => (riskTone[r.level] === "critical" ? "critical" : acc), cell.length ? riskTone[cell[0].level] : "muted");
                return (
                  <div
                    key={i}
                    className={cn(
                      "flex min-h-16 flex-col gap-1 rounded-md border p-1.5",
                      toneStyles[worst].border,
                      cell.length ? toneStyles[worst].bg : "bg-muted/30",
                    )}
                  >
                    <span className="font-mono text-[10px] text-muted-foreground">{cell.length}</span>
                    <div className="flex flex-wrap gap-1">
                      {cell.slice(0, 3).map((r) => (
                        <button
                          key={r.findingId}
                          onClick={() => onSelect(r.findingId)}
                          className={cn("truncate rounded border px-1 py-0.5 font-mono text-[9px]", toneStyles[riskTone[r.level]].badge)}
                          title={`Overall ${r.overall}`}
                        >
                          {r.findingId.slice(0, 8)}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
          <span />
          {[1, 2, 3, 4, 5].map((i) => (
            <span key={i} className="grid place-items-center pt-1 font-mono text-[10px] text-muted-foreground">
              I{i}
            </span>
          ))}
        </div>
      </section>
    </PageState>
  );
}

export function RiskPage() {
  const selected = useSelectedFinding();
  const [tab, setTab] = useState<"deep-dive" | "matrix">("deep-dive");

  return (
    <div className="space-y-4">
      <PageHeader
        title="Risk Analysis"
        description="Likelihood, impact and exploitability scoring for a single finding, plus a portfolio-wide risk matrix."
        actions={<FindingPicker value={selected.findingId} onChange={selected.select} options={selected.options} />}
      />

      <Tabs value={tab} onValueChange={(v) => setTab(v as typeof tab)}>
        <TabsList>
          <TabsTrigger value="deep-dive" className="text-xs">Selected finding deep dive</TabsTrigger>
          <TabsTrigger value="matrix" className="text-xs">Portfolio matrix</TabsTrigger>
        </TabsList>
        <TabsContent value="deep-dive" className="mt-4">
          <DeepDive findingId={selected.findingId} />
        </TabsContent>
        <TabsContent value="matrix" className="mt-4">
          <PortfolioMatrix
            onSelect={(id) => {
              selected.select(id);
              setTab("deep-dive");
            }}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
