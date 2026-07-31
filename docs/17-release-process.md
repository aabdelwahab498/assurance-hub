# 17. Release Process

## 17.1 Versioning

- **Application** (`package.json` at repo root, currently `tanstack_start_ts`
  private package): calendar-informed semver `MAJOR.MINOR.PATCH`. `MAJOR`
  bumps on breaking route/URL contract changes or a Frontend Production
  Freeze boundary (§17.3); `MINOR` on new modules/routes/features; `PATCH`
  on fixes with no contract or route change.
- **Contracts package** (`packages/contracts`, `@asap/contracts`, currently
  `1.0.0`): independent semver. Since it has zero runtime dependencies and is
  consumed by both the frozen frontend and the future ASP.NET Core backend,
  its version is the compatibility anchor between the two. Backend
  `Asap.Contracts.*` projects declare which `@asap/contracts` version they
  implement.

## 17.2 Branching and change management

- Trunk-based development against the branch connected to Lovable (per
  `AGENTS.md`: never force-push, rebase, or rewrite history on that branch,
  since Lovable syncs from it).
- Short-lived feature branches merge via PR; every PR triggers the CI/CD
  pipeline in `docs/15-deployment.md` §15.5, including a preview deployment.
- Changes to `packages/contracts` require explicit review from both a
  frontend owner and whoever owns the corresponding backend module design,
  since it is the shared seam described in `docs/14-backend-roadmap.md`.
- Changes under `src/` during the freeze window (§17.3) require the
  exception process below; changes under `docs/` do not.

## 17.3 Frontend Production Freeze v1.0

The frontend at `src/` is declared frozen at v1.0: it is a complete,
production-quality reference UI built against typed service contracts and
in-memory adapters, intended to be cut over to the ASP.NET Core backend
without UI rewrites (`docs/14-backend-roadmap.md`).

**What may still change under the freeze:**
- Adding new `src/services/<module>/http.ts` adapter files (additive, seam
  files only) and flag wiring in `src/services/core/index.ts` to enable
  backend cutover.
- Bug fixes that do not alter a route's URL, a component's public props, or
  a service's exported interface.
- Non-visual internal refactors that keep the rendered output and public
  contracts identical (verified by visual regression, §16.5).
- Copy, content, and dataset fixture updates in `dataset.ts` files (does not
  change shapes, only sample values).
- Documentation under `docs/`.

**What may not change without an explicit freeze exception, approved by the
architecture owner and recorded as a decision-log entry:**
- Route structure or URL shape under `src/routes/*`.
- Public interfaces in `src/shared/services/contracts.ts` or
  `src/services/*/types.ts`.
- Design tokens in `src/shared/tokens` or the oklch palette in `src/styles.css`.
- Anything that would break a currently-passing Playwright journey
  (`docs/16-testing-strategy.md`).

Exceptions are time-boxed, documented as a new ADR in
`docs/19-decision-log.md`, and require the same CI gates as any other change.

## 17.4 Contract change policy

`packages/contracts` changes are classified before merge:

- **Additive (non-breaking)**: new optional fields, new enum members appended
  at the end, new service methods, new event types. Ships in a `MINOR` bump
  of `@asap/contracts`. Both frontend adapters and backend implementations
  must tolerate additive changes without deployment coordination (consumers
  ignore fields they don't know about).
- **Breaking**: removing/renaming a field or method, changing a field's
  type, changing enum member semantics, tightening a previously-optional
  field to required. Ships as a `MAJOR` bump. Requires:
  1. A deprecation window: the old shape is marked `@deprecated` in the
     contracts source and kept functional for at least one full release
     cycle (minimum two weeks) alongside the new shape.
  2. Coordinated rollout: frontend adapters and backend implementations for
     the affected module are updated and deployed together, or the API
     version-negotiates (Gateway supports both shapes during the window).
  3. A decision-log entry describing why the break was necessary and what
     was considered instead.
- **Deprecation removal**: only after the deprecation window closes and
  telemetry/logs confirm zero consumers of the old shape.

## 17.5 Release checklist

1. All CI gates green (`docs/16-testing-strategy.md` §16.8) on the release
   candidate commit.
2. Contract diff reviewed against §17.4; any breaking change has a recorded
   deprecation window in flight or already closed.
3. Freeze compliance check: if the diff touches `src/`, confirm it falls
   under "may still change" in §17.3 or has a recorded exception.
4. Staging soak: release candidate deployed to staging for at least 24 hours
   with synthetic traffic and no new Sev1/Sev2 incidents.
5. Migration/backend phase check: if this release advances a
   `docs/14-backend-roadmap.md` phase, its exit criteria are met and
   recorded.
6. Observability check: dashboards and alerts for the affected modules
   updated if new endpoints/metrics were introduced (`docs/15-deployment.md`
   §15.7).
7. Rollback plan confirmed for this specific release (which of the four
   rollback paths in `docs/15-deployment.md` §15.9 applies).
8. Release notes drafted, including contract version bump and any
   deprecation windows opened or closed.

## 17.6 Gate criteria mirroring the Release Readiness Center

This repository's own release gate mirrors the product concept it ships
(`src/routes/release/gates.tsx`, `readinessScoreService`,
`qualityGateService`): a release candidate must show green across the same
categories the product evaluates for customers before it is allowed to
promote to production:

| Gate category | Source of truth in this repo |
|---|---|
| Quality | Lint, typecheck, unit/component test pass rate (§16.8) |
| Security | Dependency audit, no unresolved critical findings against the repo itself |
| Accessibility | Axe pass rate on frozen routes (§16.4) |
| Performance | Budgets in §16.6 |
| Business validation | Product owner sign-off that the release matches `docs/01-product-vision.md` scope for the cycle |
| Compliance/Freeze | Freeze compliance check (§17.5 step 3) |

A release with any red gate does not promote, exactly as the product's own
Release Readiness Center would block a customer release with a red gate.

## 17.7 Hotfix process

1. Branch from the currently deployed production tag, not from trunk, to
   avoid pulling in unreleased work.
2. Fix is scoped to the minimum change; if it requires a contract change, it
   must be additive (§17.4) — hotfixes never carry breaking contract changes.
3. Abbreviated CI gate: lint, typecheck, unit/component tests for the
   affected module, and the specific E2E journey(s) covering the regression,
   must pass; the full nightly suite is not a hard blocker for the hotfix
   merge but must pass on the next nightly run.
4. Deploy directly to production following the standard CI/CD pipeline
   stages (skipping only the staging soak period, not the pipeline stages
   themselves).
5. Backport the hotfix into trunk immediately after production deploy so the
   next regular release does not regress it.
6. Record the incident and fix in `docs/19-decision-log.md` if it reflects an
   architectural gap, otherwise in standard incident tracking.
