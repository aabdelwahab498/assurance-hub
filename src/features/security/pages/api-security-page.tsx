import { useQuery } from "@tanstack/react-query";
import { apiSpecsQuery } from "../queries";
import { DomainSecurityPage } from "./domain-security-page";

export function ApiSecurityPage() {
  const specs = useQuery(apiSpecsQuery());

  return (
    <DomainSecurityPage
      domain="api"
      title="API Security"
      description="REST, GraphQL and gRPC contract coverage, auth flaws and injection findings across every registered API."
      extra={
        specs.data && specs.data.length > 0 ? (
          <div className="panel p-4">
            <h2 className="mb-3 text-sm font-semibold">API specifications</h2>
            <div className="space-y-2">
              {specs.data.map((s) => (
                <div key={s.id} className="flex items-center justify-between gap-3 rounded-md border border-border p-2.5 text-xs">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-foreground">{s.name}</p>
                    <p className="text-[11px] uppercase text-muted-foreground">{s.kind}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-4 font-mono tabular-nums text-muted-foreground">
                    <span>{s.covered}/{s.endpoints} covered</span>
                    <span className={s.issues > 0 ? "text-critical" : "text-success"}>{s.issues} issues</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : null
      }
    />
  );
}
