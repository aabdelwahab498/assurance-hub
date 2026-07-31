import { Link } from "@tanstack/react-router";
import { ArrowRight, Clock, Pin, PinOff, Sparkle, TrendingDown, TrendingUp } from "lucide-react";
import { Area, AreaChart, ResponsiveContainer } from "recharts";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { EmptyState, ToneBadge } from "@/shared/components";
import { relativeTime } from "@/shared/utils/format";
import type {
  HomeRecommendation,
  HomeSignal,
  LearningCard,
  MissionCard,
  ProductHealth,
  QuickPrompt,
  RecentWorkItem,
} from "@/services/home";
import { homeIcon } from "../icon-map";

export function SectionHeading({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
      <div>
        <h2 className="text-sm font-semibold">{title}</h2>
        {description && <p className="text-xs text-muted-foreground">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function CardsSkeleton({ count = 4, height = 96 }: { count?: number; height?: number }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: count }).map((_, i) => (
        <Skeleton key={i} style={{ height }} className="w-full" />
      ))}
    </div>
  );
}

const signalTone = {
  info: "info",
  success: "success",
  warning: "medium",
  critical: "critical",
  muted: "muted",
} as const;

export function CopilotPanel({
  greeting,
  userName,
  message,
  signals,
}: {
  greeting: string;
  userName: string;
  message: string;
  signals: HomeSignal[];
}) {
  return (
    <section className="panel p-4 sm:p-5">
      <div className="flex gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-md bg-primary/10 text-primary">
          <Sparkle className="size-4" />
        </span>
        <div className="min-w-0 space-y-1.5">
          <p className="text-sm font-semibold">
            Hello {userName} 👋 <span className="font-normal text-muted-foreground">{greeting}</span>
          </p>
          <p className="max-w-3xl text-[13px] leading-relaxed text-muted-foreground">{message}</p>
        </div>
      </div>

      {signals.length > 0 && (
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {signals.map((signal) => (
            <article key={signal.id} className="rounded-md border border-border bg-muted/30 p-3">
              <div className="flex items-start justify-between gap-2">
                <p className="text-[13px] font-medium">{signal.title}</p>
                <ToneBadge tone={signalTone[signal.tone]}>
                  {signal.progress !== undefined ? `${signal.progress}%` : "Now"}
                </ToneBadge>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">{signal.message}</p>
              {signal.metrics && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {signal.metrics.map((metric) => (
                    <ToneBadge key={metric.label} tone={metric.tone ?? "muted"}>
                      {metric.value} {metric.label}
                    </ToneBadge>
                  ))}
                </div>
              )}
              {signal.progress !== undefined && <Progress value={signal.progress} className="mt-2.5 h-1.5" />}
              <Button asChild size="sm" variant="outline" className="mt-3">
                <Link to={signal.actionHref}>
                  {signal.actionLabel} <ArrowRight className="size-3.5" />
                </Link>
              </Button>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

export function QuickPrompts({ prompts, onSelect }: { prompts: QuickPrompt[]; onSelect: (p: QuickPrompt) => void }) {
  return (
    <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {prompts.map((prompt) => {
        const Icon = homeIcon(prompt.icon);
        return (
          <button
            key={prompt.id}
            type="button"
            onClick={() => onSelect(prompt)}
            className="group panel flex items-start gap-3 p-3 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40"
          >
            <span className="grid size-8 shrink-0 place-items-center rounded-md bg-muted text-muted-foreground transition-colors group-hover:bg-primary/10 group-hover:text-primary">
              <Icon className="size-4" />
            </span>
            <span className="min-w-0">
              <span className="flex items-center gap-1.5 text-[13px] font-medium">
                {prompt.label}
                {prompt.comingSoon && (
                  <span className="rounded border border-border px-1 font-mono text-[10px] text-muted-foreground">
                    soon
                  </span>
                )}
              </span>
              <span className="mt-0.5 block text-[11px] leading-snug text-muted-foreground">{prompt.description}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

const accentRing = {
  primary: "text-primary",
  info: "text-info",
  success: "text-success",
  warning: "text-medium",
  critical: "text-critical",
} as const;

export function MissionCards({ cards }: { cards: MissionCard[] }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
      {cards.map((card) => {
        const Icon = homeIcon(card.icon);
        return (
          <Link
            key={card.id}
            to={card.href}
            className="group panel flex flex-col p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40"
          >
            <span className={cn("grid size-9 place-items-center rounded-md bg-muted", accentRing[card.accent])}>
              <Icon className="size-4" />
            </span>
            <p className="mt-3 text-[13px] font-semibold">{card.title}</p>
            <p className="mt-1 flex-1 text-[11px] leading-snug text-muted-foreground">{card.purpose}</p>
            <span className="mt-3 flex items-center justify-between border-t border-border pt-2 text-[11px]">
              <span className="text-muted-foreground">{card.metricLabel}</span>
              <span className="font-semibold tabular-nums">{card.metricValue}</span>
            </span>
          </Link>
        );
      })}
    </div>
  );
}

const statusTone = {
  healthy: "success",
  running: "info",
  attention: "medium",
  failed: "critical",
} as const;

export function RecentWork({
  items,
  onTogglePin,
}: {
  items: RecentWorkItem[];
  onTogglePin: (item: RecentWorkItem) => void;
}) {
  if (items.length === 0) {
    return (
      <EmptyState
        icon={<Clock className="size-5" />}
        title="Nothing here yet"
        description="Analyze a website to start building your workspace history."
      />
    );
  }
  return (
    <div className="grid gap-2.5 md:grid-cols-2 xl:grid-cols-3">
      {items.map((item) => (
        <article key={item.id} className="panel flex items-start gap-3 p-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <p className="truncate text-[13px] font-medium">{item.title}</p>
              <ToneBadge tone={statusTone[item.status]}>{item.status}</ToneBadge>
            </div>
            <p className="mt-0.5 truncate text-[11px] text-muted-foreground">{item.subtitle}</p>
            <p className="mt-1 font-mono text-[10px] text-muted-foreground">{relativeTime(item.updatedAt)}</p>
            <Button asChild size="sm" variant="outline" className="mt-2.5">
              <Link to={item.href}>
                Continue <ArrowRight className="size-3.5" />
              </Link>
            </Button>
          </div>
          <button
            type="button"
            aria-label={item.pinned ? `Unpin ${item.title}` : `Pin ${item.title}`}
            onClick={() => onTogglePin(item)}
            className={cn(
              "rounded-md border border-border p-1.5 transition-colors hover:text-foreground",
              item.pinned ? "text-primary" : "text-muted-foreground",
            )}
          >
            {item.pinned ? <Pin className="size-3.5" /> : <PinOff className="size-3.5" />}
          </button>
        </article>
      ))}
    </div>
  );
}

export function Recommendations({ items }: { items: HomeRecommendation[] }) {
  return (
    <div className="grid gap-2.5 md:grid-cols-2 xl:grid-cols-3">
      {items.map((item) => (
        <article key={item.id} className="panel flex flex-col p-4">
          <div className="flex items-start justify-between gap-2">
            <p className="text-[13px] font-medium">{item.title}</p>
            <ToneBadge tone={item.severity}>{item.severity}</ToneBadge>
          </div>
          <p className="mt-1 flex-1 text-[11px] leading-snug text-muted-foreground">{item.detail}</p>
          <div className="mt-3 flex items-center justify-between border-t border-border pt-2.5">
            <div>
              <p className="text-[10px] uppercase tracking-[0.14em] text-muted-foreground">{item.impactLabel}</p>
              <p className="text-sm font-semibold tabular-nums text-success">{item.impactValue}</p>
            </div>
            <Button asChild size="sm">
              <Link to={item.actionHref}>{item.actionLabel}</Link>
            </Button>
          </div>
        </article>
      ))}
    </div>
  );
}

export function HealthSnapshot({ health }: { health: ProductHealth }) {
  return (
    <div className="grid gap-3 lg:grid-cols-[220px_minmax(0,1fr)]">
      <div className="panel flex flex-col items-center justify-center p-5">
        <p className="text-[11px] uppercase tracking-[0.16em] text-muted-foreground">Overall health</p>
        <p className="mt-2 text-4xl font-semibold tabular-nums">{health.overall}</p>
        <p
          className={cn(
            "mt-1 flex items-center gap-1 text-xs",
            health.overallDelta >= 0 ? "text-success" : "text-critical",
          )}
        >
          {health.overallDelta >= 0 ? <TrendingUp className="size-3" /> : <TrendingDown className="size-3" />}
          {health.overallDelta > 0 ? "+" : ""}
          {health.overallDelta}% vs last period
        </p>
        <p className="mt-2 font-mono text-[10px] text-muted-foreground">Updated {relativeTime(health.updatedAt)}</p>
      </div>
      <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
        {health.dimensions.map((dimension) => (
          <div key={dimension.id} className="panel p-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-muted-foreground">{dimension.label}</p>
              <span
                className={cn(
                  "text-[11px] tabular-nums",
                  dimension.delta >= 0 ? "text-success" : "text-critical",
                )}
              >
                {dimension.delta > 0 ? "+" : ""}
                {dimension.delta}
              </span>
            </div>
            <p className="mt-1 text-xl font-semibold tabular-nums">{dimension.score}</p>
            <div className="mt-1 h-9">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={dimension.trend.map((value, index) => ({ index, value }))}>
                  <Area
                    type="monotone"
                    dataKey="value"
                    stroke="var(--color-primary)"
                    fill="var(--color-primary)"
                    fillOpacity={0.12}
                    strokeWidth={1.5}
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function LearningCards({ cards }: { cards: LearningCard[] }) {
  return (
    <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
      {cards.map((card) => (
        <Link
          key={card.id}
          to={card.href}
          className="group panel p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40"
        >
          <div className="flex items-center justify-between">
            <ToneBadge tone="info">{card.topic}</ToneBadge>
            <span className="font-mono text-[10px] text-muted-foreground">{card.readingMinutes} min</span>
          </div>
          <p className="mt-2 text-[13px] font-semibold">{card.title}</p>
          <p className="mt-1 text-[11px] leading-snug text-muted-foreground">{card.summary}</p>
          <span className="mt-2 inline-flex items-center gap-1 text-[11px] text-primary">
            Open guide <ArrowRight className="size-3 transition-transform group-hover:translate-x-0.5" />
          </span>
        </Link>
      ))}
    </div>
  );
}
