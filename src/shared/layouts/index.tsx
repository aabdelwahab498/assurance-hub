import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { PageHeader } from "@/components/common/page-header";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { componentSizes } from "@/shared/tokens";

interface BaseLayoutProps {
  title: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}

/** List/table management screens: header + toolbar + grid. */
export function ManagementLayout({
  title,
  description,
  actions,
  toolbar,
  children,
  className,
}: BaseLayoutProps & { toolbar?: ReactNode }) {
  return (
    <div className={cn("space-y-5", className)}>
      <PageHeader title={title} description={description} actions={actions} />
      {toolbar}
      {children}
    </div>
  );
}

/** Authoring/editing screens with an optional side rail. */
export function WorkspaceLayout({
  title,
  description,
  actions,
  sidebar,
  children,
  className,
}: BaseLayoutProps & { sidebar?: ReactNode }) {
  return (
    <div className={cn("space-y-5", className)}>
      <PageHeader title={title} description={description} actions={actions} />
      <div className={cn("grid gap-4", sidebar && "lg:grid-cols-[minmax(0,1fr)_300px]")}>
        <div className="min-w-0">{children}</div>
        {sidebar && <aside className="min-w-0 space-y-4">{sidebar}</aside>}
      </div>
    </div>
  );
}

/** Terminal/console screens: fixed header, scroll-locked output area. */
export function ConsoleLayout({
  title,
  description,
  actions,
  statusBar,
  children,
  className,
}: BaseLayoutProps & { statusBar?: ReactNode }) {
  return (
    <div className={cn("flex h-full min-h-0 flex-col gap-4", className)}>
      <PageHeader title={title} description={description} actions={actions} />
      {statusBar}
      <div className="min-h-0 flex-1 overflow-hidden rounded-lg border border-border bg-card">
        {children}
      </div>
    </div>
  );
}

/** Live metrics screens: KPI strip above a content area. */
export function MonitoringLayout({
  title,
  description,
  actions,
  metrics,
  children,
  className,
}: BaseLayoutProps & { metrics?: ReactNode }) {
  return (
    <div className={cn("space-y-5", className)}>
      <PageHeader title={title} description={description} actions={actions} />
      {metrics && <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{metrics}</div>}
      {children}
    </div>
  );
}

/** Resizable two-pane layout wrapper for browse + preview screens. */
export function SplitLayout({
  left,
  right,
  leftWidth = 380,
  className,
}: {
  left: ReactNode;
  right: ReactNode;
  leftWidth?: number;
  className?: string;
}) {
  return (
    <div
      className={cn("grid min-h-0 flex-1 gap-0 lg:grid-cols-[var(--left)_minmax(0,1fr)]", className)}
      style={{ ["--left" as string]: `${leftWidth}px` }}
    >
      <div className="min-h-0 overflow-auto border-r border-border">{left}</div>
      <div className="min-h-0 overflow-auto">{right}</div>
    </div>
  );
}

/** Entity detail screens: breadcrumbed header, meta strip, tabbed body. */
export function DetailLayout({
  title,
  description,
  actions,
  breadcrumb,
  meta,
  children,
  className,
}: BaseLayoutProps & { breadcrumb?: ReactNode; meta?: ReactNode }) {
  return (
    <div className={cn("space-y-5", className)}>
      {breadcrumb}
      <PageHeader title={title} description={description} actions={actions} />
      {meta && <div className="panel px-4 py-3">{meta}</div>}
      {children}
    </div>
  );
}

export interface WizardStep {
  id: string;
  label: string;
  description?: string;
}

/** Multi-step creation flows (new project, new schedule, report builder). */
export function WizardLayout({
  title,
  description,
  steps,
  currentStep,
  onStepChange,
  onBack,
  onNext,
  nextLabel = "Continue",
  children,
  className,
}: {
  title: string;
  description?: string;
  steps: WizardStep[];
  currentStep: number;
  onStepChange?: (index: number) => void;
  onBack?: () => void;
  onNext?: () => void;
  nextLabel?: string;
  children: ReactNode;
  className?: string;
}) {
  const percent = ((currentStep + 1) / steps.length) * 100;
  return (
    <div className={cn("mx-auto w-full max-w-4xl space-y-5", className)}>
      <div>
        <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      </div>
      <div className="space-y-2">
        <Progress value={percent} className="h-1" />
        <ol className="flex flex-wrap gap-2">
          {steps.map((step, index) => (
            <li key={step.id}>
              <button
                type="button"
                onClick={() => onStepChange?.(index)}
                className={cn(
                  "rounded-md border px-2.5 py-1 text-xs transition-colors",
                  index === currentStep
                    ? "border-primary/40 bg-primary/10 text-primary"
                    : index < currentStep
                      ? "border-success/30 bg-success/10 text-success"
                      : "border-border text-muted-foreground",
                )}
              >
                {index + 1}. {step.label}
              </button>
            </li>
          ))}
        </ol>
      </div>
      <div className="panel p-4">{children}</div>
      <div className="flex justify-between">
        <Button variant="outline" onClick={onBack} disabled={currentStep === 0}>
          Back
        </Button>
        <Button onClick={onNext}>{nextLabel}</Button>
      </div>
    </div>
  );
}

/** Print-friendly report canvas. */
export function ReportLayout({
  title,
  description,
  actions,
  children,
  footer,
  className,
}: BaseLayoutProps & { footer?: ReactNode }) {
  return (
    <div className={cn("space-y-5", className)}>
      <PageHeader title={title} description={description} actions={actions} />
      <article className="panel mx-auto w-full max-w-5xl space-y-6 p-6 print:border-0 print:shadow-none">
        {children}
      </article>
      {footer && <div className="mx-auto w-full max-w-5xl">{footer}</div>}
    </div>
  );
}

/** Content plus a docked inspector rail. */
export function InspectorLayout({
  children,
  inspector,
  inspectorOpen = true,
  width = componentSizes.inspectorWidth,
  className,
}: {
  children: ReactNode;
  inspector: ReactNode;
  inspectorOpen?: boolean;
  width?: number;
  className?: string;
}) {
  return (
    <div
      className={cn("grid min-h-0 flex-1 gap-0", className)}
      style={{ gridTemplateColumns: inspectorOpen ? `minmax(0,1fr) ${width}px` : "minmax(0,1fr)" }}
    >
      <div className="min-h-0 overflow-auto">{children}</div>
      {inspectorOpen && <div className="min-h-0">{inspector}</div>}
    </div>
  );
}

/** Distraction-free full-viewport workspace (builders, live consoles). */
export function FullscreenWorkspace({
  header,
  children,
  className,
}: {
  header?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("fixed inset-0 z-40 flex flex-col bg-background", className)}>
      {header && (
        <header className="flex h-12 shrink-0 items-center gap-3 border-b border-border px-4">
          {header}
        </header>
      )}
      <ScrollArea className="min-h-0 flex-1">{children}</ScrollArea>
    </div>
  );
}
