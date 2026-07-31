/**
 * Enterprise component library barrel.
 * Modules import from `@/shared/components` — never from a sibling feature.
 */
export * from "./badges";
export * from "./cards";
export * from "./states";
export * from "./toolbar";
export * from "./panels";
export * from "./progress";
export * from "./collaboration";
export * from "./confirmation-dialog";
export * from "./release";
export * from "./action-button";
export * from "./page-state";
export * from "./form-shell";

/* Data grid — the canonical enterprise table. */
export { DataGrid as EnterpriseDataGrid, DataGrid } from "@/features/automation/components/data-grid";
export type { DataGridColumn, DataGridProps } from "@/features/automation/components/data-grid";

/* Structured content viewers. */
export {
  TerminalViewer,
  TerminalViewer as LogViewer,
  JsonViewer as JSONViewer,
  TreeView,
  CodeEditor as CodeViewer,
  DiffViewer,
} from "@/features/automation/components/viewers";
export type { TreeNode } from "@/features/automation/components/viewers";
export { VariableEditor } from "@/features/automation/components/variable-editor";

/* Primitives re-exported so modules have one import surface. */
export { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
export {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
export { PageHeader } from "@/components/common/page-header";
export * from "./seo";
export * from "./prompt-dialog";
