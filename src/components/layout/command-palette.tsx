import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from "@/components/ui/command";
import { navItems } from "./nav-items";
import { useUiStore } from "@/stores/ui-store";
import { globalSearchService } from "@/services/search";
import { Loader2, Moon, Play, Sun } from "lucide-react";

/**
 * Global command palette. Backed by the `globalSearchService` contract so it
 * searches every navigable page plus live projects, vulnerabilities, test
 * cases, remediation findings and reports — never a static list.
 */
export function CommandPalette() {
  const open = useUiStore((s) => s.commandOpen);
  const setOpen = useUiStore((s) => s.setCommandOpen);
  const toggleTheme = useUiStore((s) => s.toggleTheme);
  const theme = useUiStore((s) => s.theme);
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [debounced, setDebounced] = useState("");

  useEffect(() => {
    const id = setTimeout(() => setDebounced(query), 160);
    return () => clearTimeout(id);
  }, [query]);

  useEffect(() => {
    if (!open) setQuery("");
  }, [open]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen(!useUiStore.getState().commandOpen);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [setOpen]);

  const results = useQuery({
    queryKey: ["global-search", debounced],
    queryFn: () => globalSearchService.search(debounced),
    enabled: open,
    staleTime: 15_000,
  });

  const go = (to: string) => {
    setOpen(false);
    navigate({ to } as never);
  };

  const groups = results.data ?? [];
  const searching = debounced.trim().length >= 2;

  return (
    <CommandDialog open={open} onOpenChange={setOpen} shouldFilter={false}>
      {/* shouldFilter is off: relevance is decided by the search service. */}
      <CommandInput
        placeholder="Search pages, projects, findings, test cases…"
        value={query}
        onValueChange={setQuery}
      />
      <CommandList>
        {results.isFetching && (
          <div className="flex items-center gap-2 px-3 py-2 text-xs text-muted-foreground">
            <Loader2 className="size-3 animate-spin" /> Searching the workspace…
          </div>
        )}
        {!results.isFetching && groups.length === 0 && (
          <CommandEmpty>No results for “{query}”.</CommandEmpty>
        )}

        {groups.map((group) => (
          <CommandGroup key={group.kind} heading={group.label}>
            {group.results.map((result) => (
              <CommandItem key={result.id} value={result.id} onSelect={() => go(result.href)}>
                <span className="min-w-0 flex-1 truncate">{result.title}</span>
                <span className="ml-2 shrink-0 truncate text-xs text-muted-foreground">
                  {result.subtitle}
                </span>
                {result.badge && (
                  <span className="ml-2 shrink-0 rounded border border-border px-1 font-mono text-[10px] uppercase text-muted-foreground">
                    {result.badge}
                  </span>
                )}
              </CommandItem>
            ))}
          </CommandGroup>
        ))}

        {!searching && (
          <>
            <CommandSeparator />
            <CommandGroup heading="Modules">
              {navItems.map((item) => (
                <CommandItem key={item.to} value={`nav-${item.to}`} onSelect={() => go(item.to)}>
                  <item.icon className="size-4" />
                  {item.label}
                  {item.shortcut && <CommandShortcut>{item.shortcut}</CommandShortcut>}
                </CommandItem>
              ))}
            </CommandGroup>
          </>
        )}

        <CommandSeparator />
        <CommandGroup heading="Actions">
          <CommandItem value="action-scan" onSelect={() => go("/security/scans")}>
            <Play className="size-4" /> Run a new security scan
          </CommandItem>
          <CommandItem value="action-run" onSelect={() => go("/automation/runs")}>
            <Play className="size-4" /> Launch an automation run
          </CommandItem>
          <CommandItem
            value="action-theme"
            onSelect={() => {
              toggleTheme();
              setOpen(false);
            }}
          >
            {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
            Switch to {theme === "dark" ? "light" : "dark"} mode
          </CommandItem>
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}
