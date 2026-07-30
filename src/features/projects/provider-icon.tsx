import { Github, GitBranch, Gitlab, Cloudy } from "lucide-react";
import type { Provider } from "@/services/types";

export const providerLabels: Record<Provider, string> = {
  github: "GitHub",
  gitlab: "GitLab",
  "azure-devops": "Azure DevOps",
  bitbucket: "Bitbucket",
};

export function ProviderIcon({ provider, className }: { provider: Provider; className?: string }) {
  const Icon =
    provider === "github"
      ? Github
      : provider === "gitlab"
        ? Gitlab
        : provider === "azure-devops"
          ? Cloudy
          : GitBranch;
  return <Icon className={className ?? "size-4"} />;
}
