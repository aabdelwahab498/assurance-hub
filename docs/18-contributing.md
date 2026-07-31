# 18. Contributing Guide

## 18.1 Repo conventions and boundaries

Dependency direction is one-way: **routes → features → services → shared**.

- `src/routes/*` — file-based routes only (TanStack Start / TanStack Router
  conventions, see `src/routes/README.md`). A route file wires a page
  together; it does not contain business logic or dataset definitions.
- `src/features/*` — feature UI composed of pages/widgets for a module (e.g.
  `src/features/seo/pages/*`). Features import from `src/services/*` and
  `src/shared/*`, never from another feature's internals.
- `src/services/*` — typed service contracts + adapters
  (`<module>/types.ts`, `<module>/dataset.ts`, `<module>/index.ts`). Services
  depend on `src/shared/types` and `packages/contracts`, never on feature
  code.
- `src/shared/*` — the foundation layer (`src/shared/README.md`): types,
  enums, validators, constants, tokens, icons, utils, service contracts +
  registry, hooks, components, layouts, contexts, providers. Nothing here
  contains business logic, backend calls, or fake data.

**Hard rule**: never redeclare a type, enum, component, or utility that
already exists in `src/shared`. Before adding a new primitive, search
`src/shared` first (`rg <name> src/shared`). Duplicated primitives are a
review blocker.

## 18.2 Naming

- Files: kebab-case for routes and components (`action-button.tsx`,
  `use-command-palette.ts`); camelCase for service files that export a
  primary named service (`authService.ts`, `projectService.ts`) matching
  existing precedent per module.
- Types/interfaces: PascalCase (`ProjectMember`, `JobPhase`).
- Service instances: camelCase ending in `Service` (`securityDashboardService`).
- Route params: bare `$` per TanStack conventions (`$projectId`, `$runId`),
  never Next.js-style curly braces.

## 18.3 TypeScript strictness rules

- No `any`; if a shape is genuinely unknown, model it explicitly or use
  `unknown` with a narrowing guard.
- All service contracts live in `packages/contracts/*` or
  `src/shared/services/contracts.ts`/`src/services/*/types.ts` — UI code
  depends only on these interfaces, never on a concrete adapter class or
  hardcoded backend shape.
- Prefer `interface` for object shapes that adapters implement (structural
  typing against `packages/contracts`), `type` for unions/aliases.
- Run `tsgo` for type checking (TypeScript-only, no build), not
  `tsc --noEmit`, per project convention.

## 18.4 Design-token-only styling rule

- All colors come from the oklch semantic tokens in `src/styles.css` and
  their typed mirror in `src/shared/tokens/index.ts` — never raw hex/rgb
  values in component code.
- Spacing, radius, shadow, and motion values come from
  `src/shared/tokens/index.ts` (`spacing`, `radius`, `elevation`, `animation`,
  `transitions`, `typography`); do not hardcode Tailwind arbitrary values for
  things a token already covers.
- Tone-based coloring (severity, status) goes through
  `src/shared/utils/mappings.ts`, never inline conditional hex/class logic
  duplicated per feature.

## 18.5 Adding a new route/module — step by step

1. Add the contract first: if the module needs new backend-shaped types,
   add them under `packages/contracts/<context>/` (models, dtos, commands,
   queries, events, services as applicable).
2. Add the service: create `src/services/<module>/types.ts` (or extend an
   existing module), `dataset.ts` (deterministic generator, no
   `Math.random()`, no wall-clock `Date.now()`), and `index.ts` exporting the
   concrete in-memory implementation of the contract.
3. Register the service in the bootstrap path
   (`src/services/core/index.ts` `bootstrapPlatformServices()`), or via
   `src/shared/services/registry.ts` if it is a cross-cutting shared
   contract.
4. Build the feature UI under `src/features/<module>/`, resolving the
   service exclusively via `getService(...)`, never importing the adapter
   directly.
5. Add the route file under `src/routes/` following the file-based routing
   table in `src/routes/README.md`; do not hand-edit `routeTree.gen.ts`.
6. Add navigation entries and RBAC gating: wire the route into `ROUTES` in
   `src/shared/constants/index.ts`, and gate any mutating action with
   `ActionButton` against `ROLE_PERMISSIONS`.
7. Add tests: unit tests for any new util/validator, component tests for new
   UI, a contract test asserting the new service satisfies its
   `packages/contracts` interface, and an E2E journey if the module
   introduces a new user-facing flow.
8. Update `docs/00-overview.md`'s module map and, if introducing a new
   bounded context, add a row to `docs/14-backend-roadmap.md` §14.3.

## 18.6 Adding a new service contract

1. Define the interface in `packages/contracts/<context>/services.ts` (new
   context: create the folder mirroring existing contexts, with `models.ts`,
   `dtos.ts`, `commands.ts`, `queries.ts`, `events.ts`, `services.ts`,
   `index.ts`).
2. Mirror it as a TypeScript interface consumed by the frontend in
   `src/services/<module>/types.ts` or `src/shared/services/contracts.ts` if
   cross-cutting.
3. Implement the in-memory adapter in `src/services/<module>/index.ts` using
   `src/services/http.ts`'s `request()`/`paginate()` helpers so the shape of
   the eventual HTTP call is already correct.
4. Add the deterministic fixture data to `dataset.ts`.
5. Register the adapter so `getService("<key>")` resolves it.
6. Write the contract test asserting the adapter satisfies the interface.
7. Document the mapping row in `docs/14-backend-roadmap.md` §14.3 when the
   contract represents a real backend-bound capability.

## 18.7 Code review checklist

- No duplicated primitive that already exists in `src/shared`.
- No raw hex color or ad hoc spacing value; tokens used throughout.
- No feature-to-feature import; only `@/shared/...` and `@/services/...`.
- No `any`; `tsgo` passes.
- New/changed service methods match their `packages/contracts` interface
  exactly.
- New routes follow `src/routes/README.md` file-naming conventions.
- RBAC: any destructive/mutating UI action is behind `ActionButton` with the
  correct `Permission`.
- Tests added at the appropriate pyramid layer (`docs/16-testing-strategy.md`).
- If touching `src/` during the freeze window, confirms it is allowed under
  `docs/17-release-process.md` §17.3 or has a recorded exception.
- Docs updated if the change affects module map, contracts, or process.

## 18.8 Commit conventions

Conventional Commits format: `type(scope): summary`.

- Types: `feat`, `fix`, `refactor`, `docs`, `test`, `chore`, `perf`.
- Scope: the module or layer touched (`feat(security): add asset filter`,
  `docs(release-process): add hotfix procedure`,
  `refactor(shared/tokens): consolidate elevation scale`).
- Breaking contract changes include a `BREAKING CHANGE:` footer describing
  the deprecation window per `docs/17-release-process.md` §17.4.

## 18.9 Tooling commands

| Command | Purpose |
|---|---|
| `bun install` | Install dependencies (root + `packages/contracts` workspace) |
| `bun run dev` | Start local dev server (`vite dev`) |
| `bun run build` | Production build (Vite + Nitro/Cloudflare target) |
| `bun run build:dev` | Development-mode build for debugging a production-shaped bundle |
| `bun run preview` | Preview a built bundle locally |
| `bun run lint` | ESLint (flat config, Prettier-integrated) |
| `bun run format` | Prettier write |
| `tsgo` | TypeScript-only project check (preferred over `tsc --noEmit`) |
| `bunx vitest run` | Unit/component test run |
| `bunx playwright test` (or `lovable-exec test`) | End-to-end suite |
