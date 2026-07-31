import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/components";
import { PageHeader } from "@/components/common/page-header";
import { QualityOverviewPage } from "./overview-page";
import { QualityIssuesPage } from "./issues-page";
import { QualityHotspotsPage } from "./hotspots-page";
import { QualityGatePage } from "./quality-gate-page";

const tabs = [
  { id: "overview", label: "Overview" },
  { id: "issues", label: "Issues" },
  { id: "hotspots", label: "Hotspots" },
  { id: "gate", label: "Quality Gate" },
] as const;

export function QualityPage() {
  const [tab, setTab] = useState<(typeof tabs)[number]["id"]>("overview");

  return (
    <div className="space-y-5">
      <PageHeader
        title="Code Quality"
        description="Maintainability, complexity and technical debt analytics across the portfolio."
      />
      <Tabs value={tab} onValueChange={(v) => setTab(v as typeof tab)}>
        <TabsList>
          {tabs.map((t) => (
            <TabsTrigger key={t.id} value={t.id}>
              {t.label}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="overview" className="mt-4">
          <QualityOverviewPage />
        </TabsContent>
        <TabsContent value="issues" className="mt-4">
          <QualityIssuesPage />
        </TabsContent>
        <TabsContent value="hotspots" className="mt-4">
          <QualityHotspotsPage />
        </TabsContent>
        <TabsContent value="gate" className="mt-4">
          <QualityGatePage />
        </TabsContent>
      </Tabs>
    </div>
  );
}
