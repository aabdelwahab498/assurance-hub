import { useState } from "react";
import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Loader2, ShieldHalf } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";
import { authService } from "@/services/authService";
import { useTheme } from "@/hooks/use-theme";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in — AI Software Assurance Platform" },
      {
        name: "description",
        content:
          "Sign in to the AI Software Assurance Platform to access quality, automation and security operations.",
      },
      { property: "og:title", content: "Sign in — AI Software Assurance Platform" },
      {
        property: "og:description",
        content: "Enterprise access to quality, automation and security operations.",
      },
    ],
  }),
  component: AuthPage,
});

const schema = z.object({
  email: z.string().email("Enter a valid work email"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  remember: z.boolean().optional(),
});

type FormValues = z.infer<typeof schema>;

function AuthPage() {
  useTheme();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: "dana@northwind.io", password: "", remember: true },
  });

  const onSubmit = async (values: FormValues) => {
    setServerError(null);
    try {
      await authService.signIn(values);
      toast.success("Signed in", { description: "Welcome back to Northwind Technologies." });
      navigate({ to: "/" });
    } catch (error) {
      setServerError(error instanceof Error ? error.message : "Unable to sign in.");
    }
  };

  const submitting = form.formState.isSubmitting;

  return (
    <div className="relative grid min-h-screen lg:grid-cols-2">
      <div className="pointer-events-none absolute inset-0 grid-backdrop lg:hidden" />
      <div className="relative flex items-center justify-center px-6 py-16">
        <div className="w-full max-w-sm">
          <div className="flex items-center gap-2.5">
            <span className="grid size-9 place-items-center rounded-md bg-primary text-primary-foreground">
              <ShieldHalf className="size-4.5" />
            </span>
            <div>
              <p className="text-sm font-semibold leading-tight">AI Software Assurance</p>
              <p className="text-xs text-muted-foreground">Enterprise workspace</p>
            </div>
          </div>

          <h1 className="mt-8 text-2xl font-semibold tracking-tight">Sign in</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Use your organization credentials to continue.
          </p>

          {serverError && (
            <Alert variant="destructive" className="mt-5">
              <AlertDescription>{serverError}</AlertDescription>
            </Alert>
          )}

          <form onSubmit={form.handleSubmit(onSubmit)} className="mt-6 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="email">Work email</Label>
              <Input id="email" type="email" autoComplete="email" {...form.register("email")} />
              {form.formState.errors.email && (
                <p className="text-xs text-destructive">{form.formState.errors.email.message}</p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                {...form.register("password")}
              />
              {form.formState.errors.password && (
                <p className="text-xs text-destructive">{form.formState.errors.password.message}</p>
              )}
            </div>
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 text-sm text-muted-foreground">
                <Checkbox
                  checked={form.watch("remember")}
                  onCheckedChange={(v) => form.setValue("remember", Boolean(v))}
                />
                Keep me signed in
              </label>
              <button type="button" className="text-sm text-primary hover:underline">
                Forgot password?
              </button>
            </div>
            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting && <Loader2 className="size-4 animate-spin" />}
              {submitting ? "Signing in…" : "Sign in"}
            </Button>
          </form>

          <div className="my-6 flex items-center gap-3">
            <Separator className="flex-1" />
            <span className="text-xs uppercase tracking-wider text-muted-foreground">or</span>
            <Separator className="flex-1" />
          </div>

          <div className="grid gap-2">
            {(["microsoft", "okta", "github"] as const).map((p) => (
              <Button
                key={p}
                variant="outline"
                onClick={async () => {
                  await authService.signInWithSso(p);
                  navigate({ to: "/" });
                }}
              >
                Continue with <span className="capitalize">{p}</span> SSO
              </Button>
            ))}
          </div>

          <p className="mt-6 text-xs text-muted-foreground">
            Authentication is contract-driven and frontend-only in this volume.{" "}
            <Link to="/" className="text-primary hover:underline">
              Skip to dashboard
            </Link>
          </p>
        </div>
      </div>

      <div className="relative hidden overflow-hidden border-l border-border bg-surface lg:block">
        <div className="absolute inset-0 grid-backdrop" />
        <div className="relative flex h-full flex-col justify-end p-12">
          <p className="max-w-md text-2xl font-semibold leading-snug tracking-tight">
            Continuous <span className="brand-gradient-text">assurance</span> for every commit,
            pipeline and dependency.
          </p>
          <p className="mt-4 max-w-md text-sm text-muted-foreground">
            Unified quality analysis, automation testing and security operations for Fortune 500
            engineering organizations.
          </p>
          <dl className="mt-8 grid max-w-md grid-cols-3 gap-4">
            {[
              ["12.4M", "Lines analyzed"],
              ["1,284", "Automation runs"],
              ["99.98%", "Platform uptime"],
            ].map(([v, l]) => (
              <div key={l}>
                <dt className="font-mono text-lg font-semibold tabular-nums">{v}</dt>
                <dd className="text-xs text-muted-foreground">{l}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </div>
  );
}
