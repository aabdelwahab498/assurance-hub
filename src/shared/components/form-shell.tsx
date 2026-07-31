import { useEffect, type ReactNode } from "react";
import { useBlocker } from "@tanstack/react-router";
import { useForm, FormProvider, type DefaultValues, type FieldValues, type UseFormReturn } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { ZodType } from "zod";
import { toast } from "sonner";
import { Loader2, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface FormShellProps<T extends FieldValues> {
  schema: ZodType<T>;
  defaultValues: DefaultValues<T>;
  onSubmit: (values: T, form: UseFormReturn<T>) => void | Promise<unknown>;
  onCancel?: () => void;
  children: (form: UseFormReturn<T>) => ReactNode;
  submitLabel?: string;
  cancelLabel?: string;
  successMessage?: string;
  /** Warn before navigating away with unsaved changes. */
  guardUnsavedChanges?: boolean;
  className?: string;
  footer?: ReactNode;
}

/**
 * Single form primitive: React Hook Form + Zod validation, dirty detection,
 * unsaved-changes guard, reset/cancel/submit, pending state and feedback.
 */
export function FormShell<T extends FieldValues>({
  schema,
  defaultValues,
  onSubmit,
  onCancel,
  children,
  submitLabel = "Save changes",
  cancelLabel = "Cancel",
  successMessage = "Changes saved",
  guardUnsavedChanges = true,
  className,
  footer,
}: FormShellProps<T>) {
  const form = useForm<T>({
    resolver: zodResolver(schema as never),
    defaultValues,
    mode: "onBlur",
  });

  const { isDirty, isSubmitting, errors } = form.formState;

  useBlocker({
    shouldBlockFn: () => guardUnsavedChanges && isDirty && !isSubmitting,
    enableBeforeUnload: () => guardUnsavedChanges && isDirty,
    withResolver: false,
  });

  useEffect(() => {
    const root = errors.root?.message;
    if (root) toast.error(root);
  }, [errors.root?.message]);

  const submit = form.handleSubmit(async (values) => {
    try {
      await onSubmit(values, form);
      form.reset(values as DefaultValues<T> as T);
      toast.success(successMessage);
    } catch (error) {
      const message = error instanceof Error ? error.message : "The request could not be completed";
      form.setError("root", { message });
    }
  });

  return (
    <FormProvider {...form}>
      <form onSubmit={submit} className={cn("space-y-5", className)} noValidate>
        {children(form)}

        {errors.root?.message && (
          <p role="alert" className="text-sm text-critical">
            {errors.root.message}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
          <Button type="submit" size="sm" disabled={isSubmitting || !isDirty} aria-busy={isSubmitting}>
            {isSubmitting && <Loader2 className="size-3.5 animate-spin" aria-hidden />}
            {submitLabel}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={!isDirty || isSubmitting}
            onClick={() => form.reset()}
          >
            <RotateCcw className="size-3.5" aria-hidden /> Reset
          </Button>
          {onCancel && (
            <Button type="button" size="sm" variant="ghost" onClick={onCancel} disabled={isSubmitting}>
              {cancelLabel}
            </Button>
          )}
          {isDirty && (
            <span className="text-xs text-muted-foreground" role="status">
              Unsaved changes
            </span>
          )}
          {footer}
        </div>
      </form>
    </FormProvider>
  );
}
