import { useState, type ComponentProps, type ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { usePlatformOptional } from "@/shared/contexts";
import type { Permission } from "@/shared/enums";

export interface ActionButtonProps extends Omit<ComponentProps<typeof Button>, "onClick"> {
  /** Async action; the button owns its pending state. */
  onAction?: () => void | Promise<unknown>;
  /** Permission required to enable the button. */
  permission?: Permission;
  /** Toast shown when the action resolves. */
  successMessage?: string;
  /** Toast shown when the action rejects. Defaults to the error message. */
  errorMessage?: string;
  /** When set, the action is gated behind a confirmation dialog. */
  confirm?: { title: string; description?: string; actionLabel?: string; destructive?: boolean };
  loadingLabel?: string;
  children?: ReactNode;
}

/**
 * The single button primitive for every mutating action:
 * pending state, permission awareness, confirmation and toast feedback.
 */
export function ActionButton({
  onAction,
  permission,
  successMessage,
  errorMessage,
  confirm,
  loadingLabel,
  children,
  disabled,
  ...props
}: ActionButtonProps) {
  const platform = usePlatformOptional();
  const [pending, setPending] = useState(false);
  const [open, setOpen] = useState(false);

  const allowed = !permission || !platform ? true : platform.can(permission);
  const isDisabled = disabled || pending || !allowed;

  const run = async () => {
    if (!onAction) return;
    setPending(true);
    try {
      await onAction();
      if (successMessage) toast.success(successMessage);
    } catch (error) {
      toast.error(errorMessage ?? (error instanceof Error ? error.message : "Action failed"));
    } finally {
      setPending(false);
    }
  };

  const button = (
    <Button
      {...props}
      disabled={isDisabled}
      aria-busy={pending || undefined}
      onClick={() => (confirm ? setOpen(true) : void run())}
    >
      {pending ? <Loader2 className="size-3.5 animate-spin" aria-hidden /> : props.children}
      {pending ? (loadingLabel ?? children) : children}
    </Button>
  );

  const trigger = allowed ? (
    button
  ) : (
    <Tooltip>
      <TooltipTrigger asChild>
        <span tabIndex={0}>{button}</span>
      </TooltipTrigger>
      <TooltipContent>You do not have permission to perform this action.</TooltipContent>
    </Tooltip>
  );

  if (!confirm) return trigger;

  return (
    <>
      {trigger}
      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{confirm.title}</AlertDialogTitle>
            {confirm.description && (
              <AlertDialogDescription>{confirm.description}</AlertDialogDescription>
            )}
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className={confirm.destructive ? "bg-critical text-white hover:bg-critical/90" : undefined}
              onClick={() => void run()}
            >
              {confirm.actionLabel ?? "Confirm"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
