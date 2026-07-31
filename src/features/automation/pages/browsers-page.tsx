import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Chrome, Compass, Gauge, Globe, Play, ShieldCheck } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { EmptyState, ErrorState, LoadingRows } from "@/components/common/data-states";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { browsersQuery } from "../queries";
import type { BrowserTarget } from "@/services/automation/types";
import { titleCase } from "../lib/format";

const engineIcon: Record<BrowserTarget["engine"], typeof Chrome> = {
  chrome: Chrome,
  edge: Compass,
  firefox: Globe,
  safari: Compass,
};

export function BrowserLabPage() {
  const qc = useQueryClient();
  const { data, isPending, isError, refetch } = useQuery(browsersQuery());
  const [search, setSearch] = useState("");
  const [engine, setEngine] = useState("all");
  const [channel, setChannel] = useState("all");
  const [viewport, setViewport] = useState("all");
  const [detail, setDetail] = useState<BrowserTarget | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<{ browser: BrowserTarget; kind: "launch" | "reserve" } | null>(
    null,
  );

  const browsers = data ?? [];
  const filtered = useMemo(
    () =>
      browsers.filter((b) => {
        const matchesSearch =
          !search ||
          `${b.label} ${b.version} ${b.engine}`.toLowerCase().includes(search.toLowerCase());
        const matchesEngine = engine === "all" || b.engine === engine;
        const matchesChannel = channel === "all" || b.channel === channel;
        const matchesViewport = viewport === "all" || b.viewportClass === viewport;
        return matchesSearch && matchesEngine && matchesChannel && matchesViewport;
      }),
    [browsers, search, engine, channel, viewport],
  );

  const setBrowser = (id: string, patch: Partial<BrowserTarget>) => {
    // TODO: replace with PATCH /api/automation/browsers/{id} once ASP.NET Core endpoint exists.
    qc.setQueryData<BrowserTarget[]>(browsersQuery().queryKey, (prev) =>
      prev?.map((b) => (b.id === id ? { ...b, ...patch } : b)),
    );
  };

  const toggleAvailability = (browser: BrowserTarget) => {
    setBrowser(browser.id, { available: !browser.available });
    toast.success(`${browser.label} marked ${browser.available ? "unavailable" : "available"}`);
  };

  const toggleHeadless = (browser: BrowserTarget) => {
    setBrowser(browser.id, { headless: !browser.headless });
    toast.success(`${browser.label} headless mode ${browser.headless ? "disabled" : "enabled"}`);
  };

  const confirmAction = () => {
    if (!confirmTarget) return;
    const { browser, kind } = confirmTarget;
    if (kind === "launch") {
      setBrowser(browser.id, { activeSessions: Math.min(browser.maxSessions, browser.activeSessions + 1) });
      toast.success(`Session launched on ${browser.label}`);
    } else {
      toast.success(`${browser.label} reserved for your next run`);
    }
    setConfirmTarget(null);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Browser Lab"
        description="Browser matrix, versions and parallel capacity for cross-browser execution."
      />

      <div className="panel overflow-hidden">
        <div className="flex flex-wrap items-center gap-2 border-b border-border p-3">
          <div className="min-w-[200px] flex-1">
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search browsers, versions…"
              className="h-9"
              aria-label="Search browsers"
            />
          </div>
          {[
            { value: engine, set: setEngine, label: "Engine", options: ["chrome", "edge", "firefox", "safari"] },
            { value: channel, set: setChannel, label: "Channel", options: ["stable", "beta", "dev"] },
            { value: viewport, set: setViewport, label: "Viewport", options: ["desktop", "tablet", "mobile", "custom"] },
          ].map((f) => (
            <Select key={f.label} value={f.value} onValueChange={f.set}>
              <SelectTrigger className="h-9 w-[140px] text-xs">
                <SelectValue placeholder={f.label} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All {f.label.toLowerCase()}</SelectItem>
                {f.options.map((o) => (
                  <SelectItem key={o} value={o}>
                    {titleCase(o)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ))}
        </div>

        {isError ? (
          <ErrorState onRetry={() => refetch()} />
        ) : isPending ? (
          <LoadingRows rows={6} columns={5} />
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No browsers match these filters"
            description="Clear the filters to see the full browser matrix."
          />
        ) : (
          <div className="grid grid-cols-1 gap-3 p-3 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((b) => {
              const Icon = engineIcon[b.engine];
              const utilisation = b.maxSessions ? Math.round((b.activeSessions / b.maxSessions) * 100) : 0;
              return (
                <div key={b.id} className="rounded-lg border border-border p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Icon className="size-4 shrink-0 text-muted-foreground" />
                      <div className="min-w-0">
                        <button
                          className="truncate text-sm font-medium text-foreground hover:text-primary"
                          onClick={() => setDetail(b)}
                          aria-label={`View ${b.label} capabilities`}
                        >
                          {b.label}
                        </button>
                        <p className="text-xs text-muted-foreground">v{b.version} · {b.width}×{b.height}</p>
                      </div>
                    </div>
                    <Badge variant={b.available ? "secondary" : "outline"} className="capitalize shrink-0">
                      {b.available ? "Available" : "Disabled"}
                    </Badge>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    <Badge variant="outline" className="capitalize">{b.channel}</Badge>
                    <Badge variant="outline" className="capitalize">{b.viewportClass}</Badge>
                    {b.headless && <Badge variant="outline">Headless</Badge>}
                  </div>

                  <div className="mt-3">
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span>Session utilisation</span>
                      <span className="font-mono tabular-nums">
                        {b.activeSessions}/{b.maxSessions}
                      </span>
                    </div>
                    <Progress value={utilisation} className="mt-1 h-1.5" />
                  </div>

                  <div className="mt-3 flex items-center justify-between">
                    <Label htmlFor={`headless-${b.id}`} className="text-xs text-muted-foreground">
                      Headless
                    </Label>
                    <Switch
                      id={`headless-${b.id}`}
                      checked={b.headless}
                      onCheckedChange={() => toggleHeadless(b)}
                      aria-label={`Toggle headless mode for ${b.label}`}
                    />
                  </div>

                  <div className="mt-3 flex items-center justify-between">
                    <Label htmlFor={`avail-${b.id}`} className="text-xs text-muted-foreground">
                      Available
                    </Label>
                    <Switch
                      id={`avail-${b.id}`}
                      checked={b.available}
                      onCheckedChange={() => toggleAvailability(b)}
                      aria-label={`Toggle availability for ${b.label}`}
                    />
                  </div>

                  <div className="mt-3 flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1 text-xs"
                      disabled={!b.available || b.activeSessions >= b.maxSessions}
                      onClick={() => setConfirmTarget({ browser: b, kind: "launch" })}
                    >
                      <Play className="size-3.5" /> Launch session
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1 text-xs"
                      disabled={!b.available}
                      onClick={() => setConfirmTarget({ browser: b, kind: "reserve" })}
                    >
                      <ShieldCheck className="size-3.5" /> Reserve
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <Sheet open={!!detail} onOpenChange={(open) => !open && setDetail(null)}>
        <SheetContent className="w-full max-w-md overflow-y-auto sm:max-w-md">
          {detail && (
            <>
              <SheetHeader>
                <SheetTitle>{detail.label}</SheetTitle>
                <SheetDescription>Browser capabilities and grid capacity.</SheetDescription>
              </SheetHeader>
              <div className="mt-4 space-y-4 text-sm">
                <div className="grid grid-cols-2 gap-3">
                  <InfoRow label="Engine" value={titleCase(detail.engine)} />
                  <InfoRow label="Version" value={detail.version} />
                  <InfoRow label="Channel" value={titleCase(detail.channel)} />
                  <InfoRow label="Viewport class" value={titleCase(detail.viewportClass)} />
                  <InfoRow label="Resolution" value={`${detail.width} × ${detail.height}`} />
                  <InfoRow label="Headless" value={detail.headless ? "Enabled" : "Disabled"} />
                </div>
                <div>
                  <div className="mb-1 flex items-center justify-between text-xs text-muted-foreground">
                    <span className="flex items-center gap-1"><Gauge className="size-3" /> Capacity</span>
                    <span className="font-mono">{detail.activeSessions}/{detail.maxSessions}</span>
                  </div>
                  <Progress
                    value={detail.maxSessions ? (detail.activeSessions / detail.maxSessions) * 100 : 0}
                    className="h-1.5"
                  />
                </div>
                <div className="rounded-lg border border-border bg-muted/30 p-3 text-xs text-muted-foreground">
                  Supports screenshots, video capture, network interception and geolocation overrides via the
                  {" "}{titleCase(detail.engine)} DevTools protocol.
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      <AlertDialog open={!!confirmTarget} onOpenChange={(open) => !open && setConfirmTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirmTarget?.kind === "launch" ? "Launch a new session?" : "Reserve this browser?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirmTarget?.kind === "launch"
                ? `This will start a new automated session on ${confirmTarget?.browser.label}.`
                : `${confirmTarget?.browser.label} will be reserved exclusively for your next run.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmAction}>Confirm</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[11px] uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="font-medium text-foreground">{value}</p>
    </div>
  );
}
