import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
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
import { useJobs, useNotifications } from "@/shared/hooks";
import { JOB_PHASE_LABEL } from "@/services/core/jobs";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";

export function TopBar() {
  const setCommandOpen = useUiStore((s) => s.setCommandOpen);
  const { theme, toggleTheme } = useTheme();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { items: notifications, unreadCount, markRead, markAllRead, isLoading } = useNotifications();
  const { active: activeJobs } = useJobs();
  const navigate = useNavigate();
  const current = navItems.find((n) => (n.to === "/" ? pathname === "/" : pathname.startsWith(n.to)));

  /** A notification is an entry point: reading it marks it and jumps to source. */
  const openNotification = (id: string, href?: string) => {
    void markRead([id]);
    if (href) navigate({ to: href } as never);
  };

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
          <Button
            variant="ghost"
            size="icon"
            className="relative"
            aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ""}`}
          >
            <Bell className="size-4" />
            {unreadCount > 0 && (
              <span className="absolute right-1 top-1 min-w-4 rounded-full bg-critical px-1 font-mono text-[9px] leading-4 text-white">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-96">
          <DropdownMenuLabel className="flex items-center justify-between">
            <span>Notification center</span>
            {unreadCount > 0 && (
              <button
                onClick={() => void markAllRead()}
                className="text-xs font-normal text-muted-foreground hover:text-foreground"
              >
                Mark all read
              </button>
            )}
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          {activeJobs.length > 0 && (
            <>
              <div className="space-y-2 px-2 py-2">
                {activeJobs.slice(0, 3).map((job) => (
                  <div key={job.id} className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-medium">{job.label}</span>
                      <span className="font-mono text-[10px] text-muted-foreground">
                        {JOB_PHASE_LABEL[job.phase]}
                      </span>
                    </div>
                    <Progress value={job.progress} className="h-1" />
                  </div>
                ))}
              </div>
              <DropdownMenuSeparator />
            </>
          )}
          <ScrollArea className="max-h-80">
            {isLoading && notifications.length === 0 ? (
              <p className="px-2 py-6 text-center text-xs text-muted-foreground">Loading activity…</p>
            ) : notifications.length === 0 ? (
              <p className="px-2 py-6 text-center text-xs text-muted-foreground">You are all caught up.</p>
            ) : (
              notifications.slice(0, 20).map((n) => (
                <DropdownMenuItem
                  key={n.id}
                  className="flex-col items-start gap-0.5 py-2"
                  onSelect={() => openNotification(n.id, n.href)}
                >
                  <span className="flex w-full items-center gap-2">
                    {!n.read && <span className="size-1.5 shrink-0 rounded-full bg-primary" />}
                    <span className="truncate text-sm font-medium">{n.title}</span>
                    {n.href && (
                      <span className="ml-auto shrink-0 text-[10px] uppercase text-muted-foreground">
                        Open
                      </span>
                    )}
                  </span>
                  {n.body && (
                    <span className="line-clamp-2 text-xs text-muted-foreground">{n.body}</span>
                  )}
                </DropdownMenuItem>
              ))
            )}
          </ScrollArea>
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
