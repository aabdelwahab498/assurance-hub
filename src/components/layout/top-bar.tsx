import { Link, useRouterState } from "@tanstack/react-router";
import { Bell, Menu, Moon, Search, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useUiStore } from "@/stores/ui-store";
import { useTheme } from "@/hooks/use-theme";
import { navItems } from "./nav-items";
import { cn } from "@/lib/utils";

const notifications = [
  { id: "n1", title: "Critical vulnerability detected", detail: "Vault IdP · CVE-2026-41821" },
  { id: "n2", title: "Regression suite completed", detail: "Nimbus Console · 412 passed, 6 failed" },
  { id: "n3", title: "Pipeline failing", detail: "Vault IdP · Azure Pipelines" },
];

export function TopBar() {
  const setCommandOpen = useUiStore((s) => s.setCommandOpen);
  const { theme, toggleTheme } = useTheme();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const current = navItems.find((n) => (n.to === "/" ? pathname === "/" : pathname.startsWith(n.to)));

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border bg-background/85 px-4 backdrop-blur">
      <Sheet>
        <SheetTrigger asChild>
          <Button variant="ghost" size="icon" className="lg:hidden">
            <Menu className="size-4" />
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="w-64 p-0">
          <nav className="space-y-0.5 p-3 pt-12">
            {navItems.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm font-medium text-foreground hover:bg-accent"
              >
                <item.icon className="size-4" />
                {item.label}
              </Link>
            ))}
          </nav>
        </SheetContent>
      </Sheet>

      <div className="hidden min-w-0 items-center gap-2 text-sm md:flex">
        <span className="text-muted-foreground">Northwind</span>
        <span className="text-border">/</span>
        <span className="truncate font-medium text-foreground">{current?.label ?? "Overview"}</span>
      </div>

      <button
        onClick={() => setCommandOpen(true)}
        className="ml-auto flex h-9 w-full max-w-xs items-center gap-2 rounded-md border border-input bg-card px-3 text-sm text-muted-foreground transition-colors hover:border-ring/60 sm:w-64"
      >
        <Search className="size-3.5" />
        <span className="truncate">Search everywhere</span>
        <kbd className="ml-auto hidden rounded border border-border px-1 font-mono text-[10px] sm:block">
          ⌘K
        </kbd>
      </button>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="relative">
            <Bell className="size-4" />
            <span className="absolute right-1.5 top-1.5 size-1.5 rounded-full bg-critical" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-80">
          <DropdownMenuLabel>Notification center</DropdownMenuLabel>
          <DropdownMenuSeparator />
          {notifications.map((n) => (
            <DropdownMenuItem key={n.id} className="flex-col items-start gap-0.5 py-2">
              <span className="text-sm font-medium">{n.title}</span>
              <span className="text-xs text-muted-foreground">{n.detail}</span>
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      <Button variant="ghost" size="icon" onClick={toggleTheme} aria-label="Toggle theme">
        <Sun className={cn("size-4", theme === "dark" && "hidden")} />
        <Moon className={cn("size-4", theme !== "dark" && "hidden")} />
      </Button>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button className="flex items-center gap-2 rounded-md px-1 py-1 hover:bg-accent">
            <Avatar className="size-7">
              <AvatarFallback className="text-[11px] font-semibold">DW</AvatarFallback>
            </Avatar>
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuLabel className="flex flex-col">
            <span>Dana Whitfield</span>
            <span className="text-xs font-normal text-muted-foreground">dana@northwind.io</span>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild>
            <Link to="/settings">Settings</Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link to="/auth">Sign out</Link>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}
