import { queryOptions } from "@tanstack/react-query";
import { dashboardService } from "@/services/dashboardService";

export const dashboardOverviewQuery = (range: "7d" | "30d" | "90d" = "30d") =>
  queryOptions({
    queryKey: ["dashboard", "overview", range],
    queryFn: () => dashboardService.getOverview(range),
    staleTime: 60_000,
  });
