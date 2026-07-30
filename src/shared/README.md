# Shared Platform Foundation (Volume 2.5)

Every feature module depends on this layer. Nothing here contains business
logic, backend calls or fake implementations.

```
src/shared/
  types/        Domain models + transport primitives (interfaces only)
  enums/        Centralized enums (const objects + union types)
  validators/   Zod schemas for every form / future API payload
  constants/    Routes, roles, permissions, flags, pagination, formats
  tokens/       Typed mirror of the CSS design tokens (no visual change)
  icons/        Central lucide icon registry
  utils/        Formatting, mapping, risk, export, file, validation helpers
  services/     Service contracts + runtime registry (DI seam)
  hooks/        Search, filters, pagination, sorting, selection, export…
  components/   Enterprise component library
  layouts/      Management / Workspace / Console / Monitoring / Wizard / …
  contexts/     Platform context (org, workspace, role, feature flags)
  providers/    Composition point for cross-cutting providers
  mocks/        Centralized reference data (delete once the API is live)
```

## Backend readiness

UI code never instantiates a client. It resolves contracts:

```ts
import { getService } from "@/shared/services";

const notifications = await getService("notificationService").list({ page: 1 });
```

At bootstrap, register an adapter:

```ts
registerServices({ notificationService: httpNotificationService });
```

Swapping the in-memory adapter for the ASP.NET Core HTTP adapter requires no
change in any component, hook or page.

## Rules

1. No module redeclares a type, enum, service or component that exists here.
2. Colors come from `shared/utils/mappings` tone tokens — never raw hex.
3. Forms validate through `shared/validators`.
4. Feature code imports `@/shared/...`, never another feature's internals.
