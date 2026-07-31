import { useMemo, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowRight, LayoutDashboard, ShieldHalf } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageState } from "@/shared/components";
import { useLocalStorage } from "@/shared/hooks";
import { usePlatformOptional } from "@/shared/contexts";
import { UserRole } from "@/shared/enums";
import { actionDispatcherService, homeService, type HomePersona, type RecentWorkItem } from "@/services/home";
import {
  homeContextQuery,
  learningQuery,
  missionCardsQuery,
  missionQuery,
  productHealthQuery,
  recentWorkQuery,
  recommendationsQuery,
  suggestedActionsQuery,
} from "./queries";
import { HomeHero } from "./components/hero";
import { MissionControl } from "./components/mission-control";
import { ActionLauncher } from "./components/action-launcher";
import {
  CardsSkeleton,
  CopilotPanel,
  HealthSnapshot,
  LearningCards,
  MissionCards,
  RecentWork,
  Recommendations,
  SectionHeading,
} from "./components/sections";


const VISITS_KEY = "asap.home.visits";

function personaForRole(role: UserRole | undefined, firstVisit: boolean): HomePersona {
  if (firstVisit) return "new";
  switch (role) {
    case UserRole.Owner:
      return "executive";
    case UserRole.Admin:
      return "admin";
    case UserRole.Maintainer:
      return "qa";
    case UserRole.Engineer:
      return "security";
    case UserRole.Developer:
      return "developer";
    case UserRole.Auditor:
    case UserRole.Viewer:
      return "executive";
    default:
      return "returning";
  }
}

export function HomePage() {
  const client = useQueryClient();
  const platform = usePlatformOptional();
  const { value: visits, setValue: setVisits, hydrated } = useLocalStorage<number>(VISITS_KEY, 0);
  const navigate = useNavigate();
  const [missionId, setMissionId] = useState<string | null>(null);
  const [pendingActionId, setPendingActionId] = useState<string | null>(null);

  const persona = useMemo(
    () => personaForRole(platform?.role, hydrated && visits === 0),
    [platform?.role, hydrated, visits],
  );

  const contextQuery = useQuery(homeContextQuery(persona));
  const actionsQuery = useQuery(suggestedActionsQuery());
  const cardsQuery = useQuery(missionCardsQuery());
  const recsQuery = useQuery(recommendationsQuery());
  const healthQuery = useQuery(productHealthQuery());
  const recentQuery = useQuery(recentWorkQuery());
  const learnQuery = useQuery(learningQuery());
  const mission = useQuery(missionQuery(missionId));

  const startMutation = useMutation({
    mutationFn: (target: string) => homeService.startAnalysis(target),
    onSuccess: (created) => {
      setMissionId(created.id);
      setVisits((prev) => prev + 1);
      client.setQueryData(["home", "mission", created.id], created);
      toast.success(`Analysis started for ${created.target}`);
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const cancelMutation = useMutation({
    mutationFn: () => homeService.cancelMission(missionId as string),
    onSuccess: (updated) => {
      client.setQueryData(["home", "mission", updated.id], updated);
      toast.info("Analysis cancelled");
    },
  });

  const pinMutation = useMutation({
    mutationFn: (item: RecentWorkItem) => homeService.togglePinned(item.id, !item.pinned),
    onSuccess: (updated) => {
      client.invalidateQueries({ queryKey: ["home", "recent"] });
      toast.success(updated.pinned ? "Pinned to your workspace" : "Unpinned");
    },
    onError: () => toast.error("Could not update the pinned state."),
  });

  const dispatchMutation = useMutation({
    mutationFn: (actionId: string) => actionDispatcherService.dispatch(actionId),
    onSuccess: (outcome) => {
      const toneToast = outcome.mode === "wizard" ? toast.info : toast.success;
      toneToast(outcome.title, { description: outcome.message });
      client.invalidateQueries({ queryKey: ["home", "actions"] });
      navigate({
        to: outcome.target.href,
        search: outcome.target.search,
      } as never);
    },
    onError: (error: Error) => toast.error(error.message),
    onSettled: () => setPendingActionId(null),
  });


  if (missionId && mission.data) {
    return (
      <MissionControl
        mission={mission.data}
        onCancel={() => cancelMutation.mutate()}
        onExit={() => setMissionId(null)}
      />
    );
  }

  return (
    <div className="space-y-8 pb-4">
      <HomeHero
        headline="How can I help improve your software today?"
        subtitle="Analyze websites, applications, APIs and source code using AI-powered testing, security analysis, SEO intelligence, performance optimization and automated remediation."
        isSubmitting={startMutation.isPending}
        onAnalyze={(target) => startMutation.mutate(target)}
      />

      <PageState
        isLoading={contextQuery.isLoading}
        isError={contextQuery.isError}
        onRetry={() => contextQuery.refetch()}
      >
        {contextQuery.data && (
          <CopilotPanel
            greeting={contextQuery.data.greeting}
            userName={contextQuery.data.userName}
            message={contextQuery.data.copilotMessage}
            signals={contextQuery.data.signals}
          />
        )}
      </PageState>

      <section>
        <SectionHeading
          title="AI Suggested Actions"
          description="Context-aware launchers — each one resolves your workspace state and runs the right workflow."
        />
        {actionsQuery.isLoading ? (
          <CardsSkeleton count={8} height={112} />
        ) : (
          <ActionLauncher
            actions={actionsQuery.data ?? []}
            pendingId={dispatchMutation.isPending ? pendingActionId : null}
            onExecute={(action) => {
              setPendingActionId(action.id);
              dispatchMutation.mutate(action.id);
            }}
          />
        )}
      </section>


      <section>
        <SectionHeading
          title="Mission cards"
          description="Every assurance capability, one sentence at a time."
          action={
            <Button asChild variant="outline" size="sm">
              <Link to="/dashboard">
                <LayoutDashboard className="size-3.5" /> Open dashboard
              </Link>
            </Button>
          }
        />
        {cardsQuery.isLoading ? <CardsSkeleton count={5} height={148} /> : <MissionCards cards={cardsQuery.data ?? []} />}
      </section>

      <section>
        <SectionHeading
          title="Continue working"
          description="Recent websites, scans, reports and pinned projects."
        />
        {recentQuery.isLoading ? (
          <CardsSkeleton count={3} height={128} />
        ) : (
          <RecentWork items={recentQuery.data ?? []} onTogglePin={(item) => pinMutation.mutate(item)} />
        )}
      </section>

      <section>
        <SectionHeading title="AI recommendations" description="Prioritised by impact, effort and risk." />
        {recsQuery.isLoading ? <CardsSkeleton count={3} height={148} /> : <Recommendations items={recsQuery.data ?? []} />}
      </section>

      <section>
        <SectionHeading
          title="Product health snapshot"
          description="Composite posture across every assurance dimension."
          action={
            <Button asChild variant="ghost" size="sm">
              <Link to="/dashboard">
                Full analytics <ArrowRight className="size-3.5" />
              </Link>
            </Button>
          }
        />
        {healthQuery.isLoading ? (
          <CardsSkeleton count={4} height={120} />
        ) : (
          healthQuery.data && <HealthSnapshot health={healthQuery.data} />
        )}
      </section>

      <section>
        <SectionHeading title="Learning center" description="Short guides that explain the why behind each check." />
        {learnQuery.isLoading ? <CardsSkeleton count={3} height={132} /> : <LearningCards cards={learnQuery.data ?? []} />}
      </section>

      <footer className="panel flex flex-wrap items-center justify-between gap-3 p-4 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-2">
          <ShieldHalf className="size-4 text-primary" /> AI Software Assurance Platform · Northwind Technologies
        </span>
        <nav className="flex flex-wrap gap-3">
          <Link to="/dashboard" className="hover:text-foreground">
            Dashboard
          </Link>
          <Link to="/reports" className="hover:text-foreground">
            Reports
          </Link>
          <Link to="/settings" className="hover:text-foreground">
            Settings
          </Link>
        </nav>
      </footer>
    </div>
  );
}
