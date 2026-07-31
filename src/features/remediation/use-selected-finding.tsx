import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Check, ChevronsUpDown } from "lucide-react";
import { useLocalStorage } from "@/shared/hooks";
import { Button } from "@/components/ui/button";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { SeverityBadge } from "@/shared/components";
import { cn } from "@/lib/utils";
import { remediationFindingQuery, remediationFindingsQuery } from "./queries";

const STORAGE_KEY = "asp.remediation.selectedFinding";

/**
 * The remediation workspace is finding-centric: every analysis page operates on
 * one selected finding. The selection is persisted so navigating between
 * Root Cause → Diff → Fix → Verification keeps the same context.
 */
export function useSelectedFinding() {
  const { value: id, setValue: setId } = useLocalStorage<string | null>(STORAGE_KEY, null);
  const list = useQuery(remediationFindingsQuery({ page: 1, pageSize: 25, sortBy: "riskScore", sortDir: "desc" }));
  const fallbackId = list.data?.items[0]?.id;

  useEffect(() => {
    if (!id && fallbackId) setId(fallbackId);
  }, [id, fallbackId, setId]);

  const effectiveId = id ?? fallbackId;
  const finding = useQuery(remediationFindingQuery(effectiveId));

  return {
    findingId: effectiveId,
    finding: finding.data,
    isLoading: list.isLoading || finding.isLoading,
    isError: list.isError || finding.isError,
    refetch: () => {
      void list.refetch();
      void finding.refetch();
    },
    select: setId,
    options: list.data?.items ?? [],
  } as const;
}

/** Header control that switches the finding every analysis page is bound to. */
export function FindingPicker({
  value,
  onChange,
  options,
}: {
  value?: string;
  onChange: (id: string) => void;
  options: { id: string; title: string; severity: string; file: string }[];
}) {
  const current = options.find((o) => o.id === value);
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" className="h-8 max-w-[420px] justify-between gap-2 text-xs">
          <span className="truncate">{current ? current.title : "Select a finding…"}</span>
          <ChevronsUpDown className="size-3.5 shrink-0 opacity-60" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[440px] p-0">
        <Command>
          <CommandInput placeholder="Search findings…" className="text-xs" />
          <CommandList>
            <CommandEmpty>No findings match that search.</CommandEmpty>
            <CommandGroup heading="Highest risk findings">
              {options.map((o) => (
                <CommandItem key={o.id} value={`${o.title} ${o.file}`} onSelect={() => onChange(o.id)} className="gap-2">
                  <Check className={cn("size-3.5", o.id === value ? "opacity-100" : "opacity-0")} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px]">{o.title}</span>
                    <span className="block truncate text-[11px] text-muted-foreground">{o.file}</span>
                  </span>
                  <SeverityBadge severity={o.severity as never} />
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
