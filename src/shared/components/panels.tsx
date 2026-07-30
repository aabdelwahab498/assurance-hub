import type { ReactNode } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import {
  ResizableHandle,
  ResizablePanel as PrimitiveResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";
import { componentSizes } from "@/shared/tokens";
import { EmptyState } from "./states";

/** Two-pane split with a draggable divider. */
export function SplitView({
  primary,
  secondary,
  direction = "horizontal",
  defaultSize = 62,
  minPrimary = 30,
  className,
}: {
  primary: ReactNode;
  secondary: ReactNode;
  direction?: "horizontal" | "vertical";
  defaultSize?: number;
  minPrimary?: number;
  className?: string;
}) {
  return (
    <ResizablePanelGroup orientation={direction} className={cn("min-h-0 flex-1", className)}>
      <PrimitiveResizablePanel
        defaultSize={`${defaultSize}`}
        minSize={`${minPrimary}`}
        className="min-w-0"
      >
        {primary}
      </PrimitiveResizablePanel>
      <ResizableHandle withHandle />
      <PrimitiveResizablePanel defaultSize={`${100 - defaultSize}`} minSize="20" className="min-w-0">
        {secondary}
      </PrimitiveResizablePanel>
    </ResizablePanelGroup>
  );
}

export { PrimitiveResizablePanel as ResizablePanel, ResizablePanelGroup, ResizableHandle };

/** List + detail composition used across every management module. */
export function MasterDetail({
  list,
  detail,
  emptyTitle = "Nothing selected",
  emptyDescription = "Select an item from the list to see its details.",
  hasSelection,
  className,
}: {
  list: ReactNode;
  detail: ReactNode;
  emptyTitle?: string;
  emptyDescription?: string;
  hasSelection: boolean;
  className?: string;
}) {
  return (
    <SplitView
      className={className}
      primary={<div className="h-full min-h-0 overflow-auto">{list}</div>}
      secondary={
        <div className="h-full min-h-0 overflow-auto border-l border-border">
          {hasSelection ? detail : <EmptyState title={emptyTitle} description={emptyDescription} />}
        </div>
      }
    />
  );
}

export function Drawer({
  open,
  onOpenChange,
  title,
  description,
  side = "right",
  width = componentSizes.inspectorWidth,
  footer,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  side?: "right" | "left" | "top" | "bottom";
  width?: number;
  footer?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side={side}
        className="flex w-full flex-col gap-0 p-0 sm:max-w-none"
        style={side === "right" || side === "left" ? { width } : undefined}
      >
        <SheetHeader className="border-b border-border px-4 py-3">
          <SheetTitle className="text-sm">{title}</SheetTitle>
          {description && <SheetDescription className="text-xs">{description}</SheetDescription>}
        </SheetHeader>
        <ScrollArea className="min-h-0 flex-1">
          <div className="p-4">{children}</div>
        </ScrollArea>
        {footer && <div className="border-t border-border p-3">{footer}</div>}
      </SheetContent>
    </Sheet>
  );
}

/** Docked right-hand inspector rail (non-modal alternative to Drawer). */
export function InspectorPanel({
  title,
  subtitle,
  onClose,
  actions,
  children,
  className,
}: {
  title: string;
  subtitle?: string;
  onClose?: () => void;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <aside className={cn("flex h-full min-h-0 flex-col border-l border-border bg-card", className)}>
      <header className="flex items-start gap-2 border-b border-border px-4 py-3">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{title}</p>
          {subtitle && <p className="truncate text-xs text-muted-foreground">{subtitle}</p>}
        </div>
        {actions}
        {onClose && (
          <Button variant="ghost" size="icon" className="size-7" onClick={onClose} aria-label="Close inspector">
            <X className="size-4" />
          </Button>
        )}
      </header>
      <ScrollArea className="min-h-0 flex-1">
        <div className="p-4">{children}</div>
      </ScrollArea>
    </aside>
  );
}

export interface PropertyRow {
  label: string;
  value: ReactNode;
  hint?: string;
}

/** Key/value property list used in inspectors and detail headers. */
export function PropertyPanel({
  rows,
  columns = 1,
  className,
}: {
  rows: PropertyRow[];
  columns?: 1 | 2;
  className?: string;
}) {
  return (
    <dl
      className={cn(
        "grid gap-x-6 gap-y-3",
        columns === 2 ? "sm:grid-cols-2" : "grid-cols-1",
        className,
      )}
    >
      {rows.map((row) => (
        <div key={row.label} className="min-w-0">
          <dt className="text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
            {row.label}
          </dt>
          <dd className="mt-1 truncate text-sm text-foreground">{row.value}</dd>
          {row.hint && <p className="text-xs text-muted-foreground">{row.hint}</p>}
        </div>
      ))}
    </dl>
  );
}
