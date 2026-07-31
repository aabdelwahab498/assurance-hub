import { useState, type FormEvent } from "react";
import { Github, Loader2, Radar, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

const EXAMPLES = ["example.com", "https://example.com", "staging.example.com"];

export function HomeHero({
  onAnalyze,
  isSubmitting,
  headline,
  subtitle,
}: {
  onAnalyze: (target: string) => void;
  isSubmitting: boolean;
  headline: string;
  subtitle: string;
}) {
  const [value, setValue] = useState("");

  const submit = (event: FormEvent) => {
    event.preventDefault();
    onAnalyze(value);
  };

  return (
    <section className="panel relative overflow-hidden px-5 py-12 text-center sm:px-10 sm:py-16">
      <div aria-hidden className="home-aurora" />
      <div aria-hidden className="grid-backdrop absolute inset-0 opacity-[0.35]" />
      <div className="relative mx-auto max-w-3xl">
        <span className="inline-flex items-center gap-2 rounded-full border border-border bg-background/70 px-3 py-1 text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground backdrop-blur">
          <Radar className="size-3 text-primary" /> AI Software Assurance Copilot
        </span>
        <h1 className="mt-5 text-balance text-3xl font-semibold leading-tight tracking-tight sm:text-4xl lg:text-[2.75rem]">
          {headline}
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-pretty text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
          {subtitle}
        </p>

        <form onSubmit={submit} className="mx-auto mt-8 flex max-w-2xl flex-col gap-2 sm:flex-row">
          <label htmlFor="home-target" className="sr-only">
            Website URL
          </label>
          <Input
            id="home-target"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="Enter website URL"
            autoComplete="url"
            className="h-11 flex-1 bg-background/80 text-sm backdrop-blur"
          />
          <Button type="submit" size="lg" className="h-11 shrink-0" disabled={isSubmitting}>
            {isSubmitting ? <Loader2 className="size-4 animate-spin" /> : <Radar className="size-4" />}
            Analyze Website
          </Button>
        </form>

        <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-[11px] text-muted-foreground">
          <span>Examples</span>
          {EXAMPLES.map((example) => (
            <button
              key={example}
              type="button"
              onClick={() => setValue(example)}
              className="rounded-md border border-border bg-background/60 px-2 py-1 font-mono transition-colors hover:border-primary/50 hover:text-foreground"
            >
              {example}
            </button>
          ))}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          {[
            { label: "Connect GitHub", icon: Github },
            { label: "Upload Project", icon: Upload },
          ].map((action) => (
            <Tooltip key={action.label}>
              <TooltipTrigger asChild>
                <span>
                  <Button variant="outline" size="sm" disabled className="pointer-events-none opacity-70">
                    <action.icon className="size-3.5" /> {action.label}
                    <span className="ml-1 rounded border border-border px-1 font-mono text-[10px]">soon</span>
                  </Button>
                </span>
              </TooltipTrigger>
              <TooltipContent>Available once source connectors ship</TooltipContent>
            </Tooltip>
          ))}
        </div>
      </div>
    </section>
  );
}
