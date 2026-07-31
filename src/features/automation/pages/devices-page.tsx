import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowDown, ArrowUp, ChevronsUpDown, Smartphone, Tablet } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { EmptyState, ErrorState, LoadingRows } from "@/components/common/data-states";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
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
import { HealthDot } from "../components/pills";
import { devicesQuery } from "../queries";
import type { DeviceTarget } from "@/services/automation/types";
import { titleCase } from "../lib/format";
import { cn } from "@/lib/utils";

type SortKey = "name" | "kind" | "os" | "status";

export function DeviceLabPage() {
  const qc = useQueryClient();
  const { data, isPending, isError, refetch } = useQuery(devicesQuery());
  const [search, setSearch] = useState("");
  const [kind, setKind] = useState("all");
  const [os, setOs] = useState("all");
  const [status, setStatus] = useState("all");
  const [location, setLocation] = useState("all");
  const [sortBy, setSortBy] = useState<SortKey>("name");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [detail, setDetail] = useState<DeviceTarget | null>(null);

  const devices = data ?? [];
  const osOptions = useMemo(() => [...new Set(devices.map((d) => d.os))], [devices]);
  const locationOptions = useMemo(() => [...new Set(devices.map((d) => d.location))], [devices]);

  const filtered = useMemo(() => {
    let out = devices.filter((d) => {
      const matchesSearch =
        !search || `${d.name} ${d.os} ${d.location}`.toLowerCase().includes(search.toLowerCase());
      const matchesKind = kind === "all" || d.kind === kind;
      const matchesOs = os === "all" || d.os === os;
      const matchesStatus = status === "all" || d.status === status;
      const matchesLocation = location === "all" || d.location === location;
      return matchesSearch && matchesKind && matchesOs && matchesStatus && matchesLocation;
    });
    out = [...out].sort((a, b) => {
      const dir = sortDir === "asc" ? 1 : -1;
      return String(a[sortBy]).localeCompare(String(b[sortBy])) * dir;
    });
    return out;
  }, [devices, search, kind, os, status, location, sortBy, sortDir]);

  const toggleSort = (key: SortKey) => {
    if (sortBy === key) setSortDir(sortDir === "asc" ? "desc" : "asc");
    else {
      setSortBy(key);
      setSortDir("asc");
    }
  };

  const setDevice = (id: string, patch: Partial<DeviceTarget>) => {
    // TODO: replace with PATCH /api/automation/devices/{id} once ASP.NET Core endpoint exists.
    qc.setQueryData<DeviceTarget[]>(devicesQuery().queryKey, (prev) =>
      prev?.map((d) => (d.id === id ? { ...d, ...patch } : d)),
    );
  };

  const reserve = (device: DeviceTarget) => {
    if (device.status !== "available") return;
    setDevice(device.id, { status: "busy" });
    toast.success(`${device.name} reserved for your session`);
  };

  const release = (device: DeviceTarget) => {
    setDevice(device.id, { status: "available" });
    toast.success(`${device.name} released back to the pool`);
  };

  const SortIcon = ({ column }: { column: SortKey }) =>
    sortBy !== column ? (
      <ChevronsUpDown className="size-3" />
    ) : sortDir === "asc" ? (
      <ArrowUp className="size-3" />
    ) : (
      <ArrowDown className="size-3" />
    );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Device Lab"
        description="Mobile device pool, OS versions and availability for real-device execution."
      />

      <div className="panel overflow-hidden">
        <div className="flex flex-wrap items-center gap-2 border-b border-border p-3">
          <div className="min-w-[200px] flex-1">
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search devices, OS, locations…"
              className="h-9"
              aria-label="Search devices"
            />
          </div>
          {[
            { value: kind, set: setKind, label: "Kind", options: ["android", "iphone", "ipad", "samsung", "pixel", "custom"] },
            { value: os, set: setOs, label: "OS", options: osOptions },
            { value: status, set: setStatus, label: "Status", options: ["available", "busy", "offline"] },
            { value: location, set: setLocation, label: "Location", options: locationOptions },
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

        <div className="flex flex-wrap items-center gap-3 border-b border-border px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
          {(["name", "kind", "os", "status"] as SortKey[]).map((key) => (
            <button
              key={key}
              onClick={() => toggleSort(key)}
              className={cn(
                "inline-flex items-center gap-1 transition-colors hover:text-foreground",
                sortBy === key && "text-foreground",
              )}
            >
              {titleCase(key)}
              <SortIcon column={key} />
            </button>
          ))}
        </div>

        {isError ? (
          <ErrorState onRetry={() => refetch()} />
        ) : isPending ? (
          <LoadingRows rows={6} columns={5} />
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No devices match these filters"
            description="Clear the filters to see the full device pool."
          />
        ) : (
          <div className="grid grid-cols-1 gap-3 p-3 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((d) => {
              const Icon = d.kind === "ipad" ? Tablet : Smartphone;
              return (
                <div key={d.id} className="rounded-lg border border-border p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Icon className="size-4 shrink-0 text-muted-foreground" />
                      <div className="min-w-0">
                        <button
                          className="truncate text-sm font-medium text-foreground hover:text-primary"
                          onClick={() => setDetail(d)}
                          aria-label={`View ${d.name} details`}
                        >
                          {d.name}
                        </button>
                        <p className="text-xs text-muted-foreground">
                          {d.os} {d.osVersion} · {d.location}
                        </p>
                      </div>
                    </div>
                    <Badge variant="outline" className="inline-flex items-center gap-1 capitalize shrink-0">
                      <HealthDot status={d.status} /> {d.status}
                    </Badge>
                  </div>

                  <p className="mt-3 font-mono text-xs text-muted-foreground">
                    {d.width}×{d.height} · @{d.pixelRatio}x
                  </p>

                  <div className="mt-3 flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1 text-xs"
                      disabled={d.status !== "available"}
                      onClick={() => reserve(d)}
                    >
                      Reserve
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1 text-xs"
                      disabled={d.status !== "busy"}
                      onClick={() => release(d)}
                    >
                      Release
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
                <SheetTitle>{detail.name}</SheetTitle>
                <SheetDescription>Device specification and viewport preview.</SheetDescription>
              </SheetHeader>
              <div className="mt-4 space-y-4 text-sm">
                <div className="grid grid-cols-2 gap-3">
                  <InfoRow label="Kind" value={titleCase(detail.kind)} />
                  <InfoRow label="OS" value={`${detail.os} ${detail.osVersion}`} />
                  <InfoRow label="Status" value={titleCase(detail.status)} />
                  <InfoRow label="Location" value={detail.location} />
                  <InfoRow label="Resolution" value={`${detail.width} × ${detail.height}`} />
                  <InfoRow label="Pixel ratio" value={`@${detail.pixelRatio}x`} />
                </div>
                <div>
                  <p className="mb-1 text-[11px] uppercase tracking-wide text-muted-foreground">Viewport preview</p>
                  <div className="flex items-center justify-center rounded-lg border border-border bg-muted/30 p-4">
                    <div
                      className="rounded-md border-2 border-foreground/30 bg-background"
                      style={{
                        width: Math.min(140, detail.width / detail.pixelRatio / 2.4),
                        height: Math.min(240, detail.height / detail.pixelRatio / 2.4),
                      }}
                    />
                  </div>
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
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
