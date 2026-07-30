import { Construction } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/common/data-states";

export function ModulePlaceholder({
  title,
  description,
  volume,
  scope,
}: {
  title: string;
  description: string;
  volume: number;
  scope: string[];
}) {
  return (
    <div className="mx-auto w-full max-w-[1200px] space-y-6">
      <PageHeader
        title={title}
        description={description}
        meta={<Badge variant="outline">Scheduled for Volume {volume}</Badge>}
      />
      <div className="panel">
        <EmptyState
          icon={<Construction className="size-5" />}
          title={`${title} ships in Volume ${volume}`}
          description="Navigation, layout and service contracts are already in place, so this module can be dropped in without refactoring."
        />
        <div className="grid gap-2 border-t border-border p-4 sm:grid-cols-2 lg:grid-cols-3">
          {scope.map((s) => (
            <div
              key={s}
              className="rounded-md border border-dashed border-border px-3 py-2 text-sm text-muted-foreground"
            >
              {s}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
