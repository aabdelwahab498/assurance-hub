import { useState } from "react";
import { PageHeader } from "@/components/common/page-header";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/components";
import { ReportsCataloguePage } from "./catalogue-page";
import { ScheduledReportsPage } from "./scheduled-page";
import { GeneratedHistoryPage } from "./generated-page";
import { ReportBuilderPage } from "./builder-page";

const tabs = [
  { id: "catalogue", label: "Catalogue" },
  { id: "scheduled", label: "Scheduled" },
  { id: "generated", label: "Generated History" },
  { id: "builder", label: "Preview / Builder" },
] as const;

export function ReportsPage() {
  const [tab, setTab] = useState<(typeof tabs)[number]["id"]>("catalogue");

  return (
    <div className="space-y-5">
      <PageHeader
        title="Reports"
        description="Executive, developer, security and compliance reporting with export pipelines."
      />
      <Tabs value={tab} onValueChange={(v) => setTab(v as typeof tab)}>
        <TabsList>
          {tabs.map((t) => (
            <TabsTrigger key={t.id} value={t.id}>
              {t.label}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="catalogue" className="mt-4">
          <ReportsCataloguePage />
        </TabsContent>
        <TabsContent value="scheduled" className="mt-4">
          <ScheduledReportsPage />
        </TabsContent>
        <TabsContent value="generated" className="mt-4">
          <GeneratedHistoryPage />
        </TabsContent>
        <TabsContent value="builder" className="mt-4">
          <ReportBuilderPage />
        </TabsContent>
      </Tabs>
    </div>
  );
}
