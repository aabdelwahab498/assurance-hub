import { queryOptions } from "@tanstack/react-query";
import { actionDispatcherService, homeService } from "@/services/home";
import type { HomePersona } from "@/services/home";

export const homeContextQuery = (persona: HomePersona) =>
  queryOptions({ queryKey: ["home", "context", persona], queryFn: () => homeService.getContext(persona) });

export const quickPromptsQuery = () =>
  queryOptions({ queryKey: ["home", "prompts"], queryFn: () => homeService.getQuickPrompts() });

export const missionCardsQuery = () =>
  queryOptions({ queryKey: ["home", "missions"], queryFn: () => homeService.getMissionCards() });

export const recommendationsQuery = () =>
  queryOptions({ queryKey: ["home", "recommendations"], queryFn: () => homeService.getRecommendations() });

export const productHealthQuery = () =>
  queryOptions({ queryKey: ["home", "health"], queryFn: () => homeService.getProductHealth() });

export const recentWorkQuery = () =>
  queryOptions({ queryKey: ["home", "recent"], queryFn: () => homeService.getRecentWork() });

export const learningQuery = () =>
  queryOptions({ queryKey: ["home", "learning"], queryFn: () => homeService.getLearningCards() });

export const missionQuery = (id: string | null) =>
  queryOptions({
    queryKey: ["home", "mission", id],
    queryFn: () => homeService.getMission(id as string),
    enabled: Boolean(id),
    refetchInterval: (query) => (query.state.data?.status === "running" ? 900 : false),
  });

export const suggestedActionsQuery = () =>
  queryOptions({
    queryKey: ["home", "actions"],
    queryFn: () => actionDispatcherService.getSuggestedActions(),
  });
