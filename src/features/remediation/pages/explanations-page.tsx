import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { Clock, Copy, SendHorizonal } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CodeViewer, PageHeader, PageState } from "@/shared/components";
import { explanationAudiencesQuery, explanationQuery } from "../queries";
import { FindingPicker, useSelectedFinding } from "../use-selected-finding";
import type { ExplanationAudience } from "@/services/remediation/types";

function copy(text: string, label: string) {
  navigator.clipboard.writeText(text).then(
    () => toast.success(`${label} copied to clipboard`),
    () => toast.error("Could not copy to clipboard"),
  );
}

function Section({
  title,
  body,
  copyLabel,
  mono,
}: {
  title: string;
  body: string;
  copyLabel: string;
  mono?: boolean;
}) {
  return (
    <section className="panel p-4">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">{title}</h2>
        <Button
          size="icon"
          variant="ghost"
          className="size-6"
          aria-label={`Copy ${copyLabel}`}
          onClick={() => copy(body, copyLabel)}
        >
          <Copy className="size-3.5" />
        </Button>
      </div>
      {mono ? (
        <CodeViewer value={body} language="text" rows={4} readOnly />
      ) : (
        <p className="text-xs leading-relaxed text-muted-foreground">{body}</p>
      )}
    </section>
  );
}

export function ExplanationsPage() {
  const navigate = useNavigate();
  const selected = useSelectedFinding();
  const audiences = useQuery(explanationAudiencesQuery());
  const [audience, setAudience] = useState<ExplanationAudience>("developer");

  useEffect(() => {
    if (audiences.data && audiences.data.length > 0 && !audiences.data.some((a) => a.value === audience)) {
      setAudience(audiences.data[0].value);
    }
  }, [audiences.data, audience]);

  const explanation = useQuery(explanationQuery(selected.findingId, audience));

  return (
    <div className="space-y-4">
      <PageHeader
        title="AI Explain Why"
        description="Audience-tailored explanations of a finding: what's wrong, why it matters and how to fix it."
        actions={
          <div className="flex items-center gap-2">
            <FindingPicker value={selected.findingId} onChange={selected.select} options={selected.options} />
            <Select value={audience} onValueChange={(v) => setAudience(v as ExplanationAudience)}>
              <SelectTrigger className="h-8 w-[160px] text-xs">
                <SelectValue placeholder="Audience" />
              </SelectTrigger>
              <SelectContent>
                {(audiences.data ?? []).map((a) => (
                  <SelectItem key={a.value} value={a.value} className="text-xs">
                    {a.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        }
      />

      <PageState
        isLoading={selected.isLoading || explanation.isLoading}
        isError={selected.isError || explanation.isError}
        onRetry={() => {
          selected.refetch();
          explanation.refetch();
        }}
        isEmpty={!selected.findingId}
        emptyTitle="No finding selected"
        emptyDescription="Pick a finding above to generate an explanation."
      >
        {explanation.data && (
          <div className="space-y-4">
            <section className="panel p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="truncate text-sm font-semibold">{explanation.data.headline}</h2>
                  <p className="mt-1 flex items-center gap-1 text-[11px] text-muted-foreground">
                    <Clock className="size-3" /> {explanation.data.readingTimeMinutes} min read · generated for{" "}
                    {audiences.data?.find((a) => a.value === audience)?.label ?? audience}
                  </p>
                </div>
                <Button size="sm" onClick={() => navigate({ to: "/remediation/fix" })}>
                  <SendHorizonal className="size-3.5" /> Send to Fix Workspace
                </Button>
              </div>
            </section>

            <div className="grid gap-4 lg:grid-cols-2">
              <Section title="What is wrong" body={explanation.data.what} copyLabel="What is wrong" />
              <Section title="Why it is wrong" body={explanation.data.why} copyLabel="Why it is wrong" />
              <Section title="Where it happens" body={explanation.data.where} copyLabel="Where it happens" mono />
              <Section title="Why it is dangerous" body={explanation.data.howDangerous} copyLabel="Why it is dangerous" />
              <Section title="Who is affected" body={explanation.data.whoIsAffected} copyLabel="Who is affected" />
              <Section title="How to fix" body={explanation.data.howToFix} copyLabel="How to fix" />
            </div>

            <section className="panel p-4">
              <h2 className="mb-2 text-sm font-semibold">Why this fix</h2>
              <p className="text-xs leading-relaxed text-muted-foreground">{explanation.data.whyThisFix}</p>
            </section>

            {explanation.data.alternatives.length > 0 && (
              <section className="panel p-4">
                <h2 className="mb-2 text-sm font-semibold">Alternatives &amp; references</h2>
                <ul className="space-y-1.5">
                  {explanation.data.alternatives.map((alt, i) => (
                    <li key={i} className="flex items-start gap-2 text-xs text-muted-foreground">
                      <span className="mt-1 size-1 shrink-0 rounded-full bg-current" />
                      {alt}
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        )}
      </PageState>
    </div>
  );
}
