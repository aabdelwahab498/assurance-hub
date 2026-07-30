import type { ReactNode } from "react";
import { Filter, Search, SlidersHorizontal, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { FilterDefinition } from "@/shared/types";

export function SearchBar({
  value,
  onChange,
  placeholder = "Search…",
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}) {
  return (
    <div className={cn("relative min-w-[200px] flex-1", className)}>
      <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
      <Input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="h-9 pl-8 text-sm"
      />
      {value && (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => onChange("")}
          className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
        >
          <X className="size-3.5" />
        </button>
      )}
    </div>
  );
}

/** Generic page/table toolbar: search on the left, filters and actions inline. */
export function Toolbar({
  children,
  actions,
  className,
}: {
  children?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-2 border-b border-border px-3 py-2.5",
        className,
      )}
    >
      {children}
      {actions && <div className="ml-auto flex items-center gap-2">{actions}</div>}
    </div>
  );
}

export interface FilterBarItem {
  id: string;
  label: string;
  value: string;
  options: { label: string; value: string }[];
  onChange: (value: string) => void;
  width?: number;
}

export function FilterBar({
  items,
  onReset,
  className,
}: {
  items: FilterBarItem[];
  onReset?: () => void;
  className?: string;
}) {
  const active = items.filter((i) => i.value && i.value !== "all").length;
  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      {items.map((item) => (
        <Select key={item.id} value={item.value} onValueChange={item.onChange}>
          <SelectTrigger className="h-9 text-xs" style={{ width: item.width ?? 150 }}>
            <SelectValue placeholder={item.label} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All {item.label.toLowerCase()}</SelectItem>
            {item.options.map((o) => (
              <SelectItem key={o.value} value={o.value}>
                {o.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ))}
      {active > 0 && onReset && (
        <Button variant="ghost" size="sm" className="h-9 text-xs" onClick={onReset}>
          <X className="size-3.5" /> Clear ({active})
        </Button>
      )}
    </div>
  );
}

/** Popover-based advanced filter builder driven by filter definitions. */
export function AdvancedFilter({
  definitions,
  values,
  onChange,
  onApply,
  onReset,
}: {
  definitions: FilterDefinition[];
  values: Record<string, string>;
  onChange: (id: string, value: string) => void;
  onApply?: () => void;
  onReset?: () => void;
}) {
  const activeCount = Object.values(values).filter((v) => v && v !== "all").length;
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" className="h-9">
          <SlidersHorizontal className="size-3.5" /> Advanced
          {activeCount > 0 && (
            <Badge variant="secondary" className="ml-1 h-4 px-1 text-[10px]">
              {activeCount}
            </Badge>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[320px] p-3">
        <div className="flex items-center gap-2 pb-2 text-sm font-medium">
          <Filter className="size-3.5 text-muted-foreground" /> Advanced filters
        </div>
        <Separator />
        <div className="space-y-3 py-3">
          {definitions.map((def) => (
            <div key={def.id} className="space-y-1.5">
              <Label className="text-xs">{def.label}</Label>
              {def.type === "text" || def.type === "number-range" ? (
                <Input
                  value={values[def.id] ?? ""}
                  onChange={(e) => onChange(def.id, e.target.value)}
                  className="h-8 text-xs"
                  placeholder={def.label}
                />
              ) : (
                <Select value={values[def.id] ?? "all"} onValueChange={(v) => onChange(def.id, v)}>
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue placeholder={def.label} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Any</SelectItem>
                    {(def.options ?? []).map((o) => (
                      <SelectItem key={o.value} value={o.value}>
                        {o.label}
                        {o.count !== undefined ? ` (${o.count})` : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>
          ))}
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" size="sm" onClick={onReset}>
            Reset
          </Button>
          <Button size="sm" onClick={onApply}>
            Apply
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

export function BulkActionBar({
  count,
  onClear,
  children,
  className,
}: {
  count: number;
  onClear: () => void;
  children: ReactNode;
  className?: string;
}) {
  if (count === 0) return null;
  return (
    <div
      className={cn(
        "flex items-center gap-2 border-b border-border bg-accent/40 px-3 py-2 text-xs",
        className,
      )}
    >
      <span className="font-medium">{count} selected</span>
      <div className="flex items-center gap-2">{children}</div>
      <Button variant="ghost" size="sm" className="ml-auto h-7 text-xs" onClick={onClear}>
        Clear
      </Button>
    </div>
  );
}
