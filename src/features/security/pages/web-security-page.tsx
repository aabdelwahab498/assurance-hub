import { useQuery } from "@tanstack/react-query";
import { webSecurityService } from "@/services/security";
import { ChartPanel, CategoryBarChart } from "../components/charts";
import { DomainSecurityPage } from "./domain-security-page";

export function WebSecurityPage() {
  const owasp = useQuery({ queryKey: ["security", "web", "owasp"], queryFn: () => webSecurityService.owaspBreakdown() });

  return (
    <DomainSecurityPage
      domain="web"
      title="Web Application Security"
      description="Cross-site scripting, injection, session and OWASP Top 10 findings across every web surface."
      extra={
        owasp.data && owasp.data.length > 0 ? (
          <ChartPanel title="OWASP Top 10 exposure" subtitle="Findings mapped to OWASP categories" height={200}>
            <CategoryBarChart data={owasp.data} dataKey="count" labelKey="label" layout="vertical" />
          </ChartPanel>
        ) : null
      }
    />
  );
}
