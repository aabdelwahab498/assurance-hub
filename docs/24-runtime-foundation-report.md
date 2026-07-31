# 24 — Core Runtime Foundation Report (Volume 2)

Scope: turn the Volume 1 skeleton into a running ASP.NET Core 9 runtime. No entities, no DbContext,
no repositories, no controllers, no business endpoints, no modules. Frontend, `packages/contracts`
and `docs/00`–`docs/23` are unmodified.

## 1. Environment verification

| Step | Result |
| --- | --- |
| `dotnet --version` | **9.0.311** (SDK provisioned in the sandbox via nixpkgs; Gap G1 from docs/23 is now closed) |
| `dotnet restore` | success, all 9 projects |
| `dotnet build Asap.sln` | **success, 0 warnings, 0 errors** |
| `dotnet test Asap.sln` | **34 passed, 0 failed** (9 architecture, 14 unit, 11 integration) |
| `dotnet run --project src/Api` | listening on `http://localhost:5080`, probes and OpenAPI served |

One bootstrap defect was found and fixed: `.editorconfig` set
`dotnet_style_require_accessibility_modifiers = always`, which with `TreatWarningsAsErrors`
failed the build on every interface member (25 × IDE0040). Changed to `for_non_interface_members`.
No architecture rule was altered.

## 2. Middleware pipeline

Registration order in `ApiFoundation.UseAsapPipeline` is the contract:

```text
HTTP request
  -> CorrelationMiddleware      accept/mint x-correlation-id + x-causation-id, tag the Activity, echo header
  -> SecurityHeadersMiddleware  nosniff, DENY, no-referrer, COOP/CORP, Permissions-Policy, strict CSP
  -> RequestLoggingMiddleware   structured access log + timing, emits x-response-time-ms
  -> UseExceptionHandler        GlobalExceptionHandler -> RFC 7807 ProblemDetails
  -> UseStatusCodePages
  -> UseAuthentication          JWT bearer scheme registered, validation disabled until Volume 3
  -> UseAuthorization           open fallback policy (nothing to protect yet)
  -> endpoint execution
HTTP response
```

Correlation is first so every later component — including the exception handler — can log the same
id. Security headers are second so they are present even on a failed request. Timing wraps the
handler but not correlation, so the measured duration is application time.

Verified live: `x-correlation-id` is minted when absent and echoed when supplied,
`x-response-time-ms: 3.2`, and all hardening headers are present on `/health/live`.

## 3. Application layer runtime (CQRS)

- `ICommand`, `ICommand<T>`, `IQuery<T>` and their handler interfaces (Volume 1) now have a runtime.
- `ICommandDispatcher` / `IQueryDispatcher` resolve exactly one handler per request and wrap it in the
  behaviour pipeline; a missing handler fails fast with a clear message.
- `IPipelineBehavior<TRequest,TResponse>` + `RequestHandlerDelegate<T>` — behaviours compose
  outermost-first: `LoggingBehavior` → `ValidationBehavior` → handler.
- `IMapper<TSource,TDestination>` and `IMapperResolver` — mapping stays explicit and hand-written so
  the wire shape cannot drift from `packages/contracts`.
- `IApplicationService` marker for future multi-use-case orchestration.
- `Unit` value type lets void commands and value-returning requests share one pipeline.

Zero commands, queries, handlers, validators or mappers are registered.

## 4. Validation foundation

`IValidator<T>` (Shared) returns `Result`, never throws. `ValidationBehavior` runs every registered
validator before the handler and short-circuits on the first failure. `ValidationFailures` accumulates
field-level messages and produces `Error.Validation(...)` with a `field -> messages[]` dictionary,
which `ErrorMapping` renders as the RFC 7807 `errors` extension — the exact shape the frozen frontend
already expects. No business validator exists.

## 5. Result and error integration

`ErrorMapping` is the single translation point:

| ErrorCode | HTTP | slug |
| --- | --- | --- |
| ValidationFailed | 400 | `validation_failed` |
| Unauthorized | 401 | `unauthorized` |
| Forbidden | 403 | `forbidden` |
| NotFound | 404 | `not_found` |
| Conflict | 409 | `conflict` |
| RateLimited | 429 | `rate_limited` |
| DependencyFailure | 502 | `dependency_failure` |
| InternalError | 500 | `internal_error` |

Every payload carries `type`, `title`, `status`, `detail`, `instance`, `code` and `traceId`, matching
`ProblemDetails` in `packages/contracts/common/errors.ts`. Three entry points feed it:
`ResultHttpExtensions.ToHttpResult(...)` for endpoints, `GlobalExceptionHandler` for unhandled
exceptions (stack trace only in Development), and ASP.NET's own status-code pages. Result stays the
transport for expected failures; exceptions remain reserved for faults.

## 6. API foundation

OpenAPI document at `/openapi/v1.json` with platform metadata and a JWT bearer security scheme.
Versioning is URL-segment based: `ApiVersions.MapApiVersion("v1")` creates the `/api/v1` group that
all future module endpoints must attach to; the group exists and is empty. Response conventions live
in `ResultHttpExtensions` (200/201/204/problem). Health: `/health`, `/health/live` (process only) and
`/health/ready` (dependency checks), all JSON and excluded from the OpenAPI document.

## 7. Authentication preparation

`AddPlatformAuthentication` registers the JWT bearer scheme bound to `Asap:Authentication:Jwt`
(`Enabled=false` by default — issuer/audience/lifetime/signature validation are all off, and no key
material exists). `AsapClaimTypes` fixes the claim names (`sub`, `email`, `name`, `asap:tenant`,
`asap:workspace`, `asap:role`, `asap:permission`). `ClaimsContext` implements `ICurrentUser`,
`ITenantContext` and `IPermissionContext` from the ambient principal and resolves to an anonymous,
**unresolved** scope when no token is present — it never fabricates a user or tenant. No user store,
login flow, role or policy exists; that is Volume 3.

## 8. Dependency direction

The matrix in docs/22 is unchanged and now machine-enforced by nine architecture tests, including
three new rules: Modules may not reference Infrastructure or Api; Shared/Domain may not reference
ASP.NET Core or EF Core; Application may not reference ASP.NET Core; and no type named
`*Controller`, `*DbContext` or `*Repository` may exist in any layer. Infrastructure gained a
framework reference to ASP.NET Core (for `IHttpContextAccessor` and JWT bearer) — permitted, since it
is the adapter layer, and the guard test proves the leak stops there.

## 9. Testing foundation

| Project | Purpose | Tests |
| --- | --- | --- |
| `tests/Shared.TestKit` | `UnitTestBase`, `FixedClock`, fake correlation/tenant/permission contexts, `RecordingLogger` (not a test project) | — |
| `tests/Unit.Tests` | Result semantics, error→HTTP mapping, validation behaviour short-circuit | 14 |
| `tests/Integration.Tests` | `ApiFactory` (WebApplicationFactory) boots the real host: health probes, OpenAPI, 404, correlation, timing, security headers | 11 |
| `tests/Architecture.Tests` | dependency-rule and no-business-logic guards | 9 |

No feature tests exist because no feature exists.

## 10. Completion criteria

| Criterion | Status |
| --- | --- |
| Backend builds | PASS — 0 warnings, 0 errors |
| Tests pass | PASS — 34/34 |
| API starts | PASS — `http://localhost:5080` |
| Health endpoints work | PASS — `/health`, `/health/live`, `/health/ready` return `healthy` |
| Middleware pipeline operational | PASS — verified via live headers and access log |
| CQRS foundation | PASS — dispatchers + behaviour pipeline, no requests |
| Validation foundation | PASS — validator port, pipeline, error mapping |
| Authentication preparation | PASS — scheme, claims, contexts; disabled by default |
| Architecture rules valid | PASS — 9 guard tests |
| No business logic | PASS — grep guard + reflection guard |

## 11. Remaining gaps

- **G3 — no observability exporter.** Correlation and `Activity` tags are in place, but no
  OpenTelemetry pipeline is configured. Volume 2.2.
- **G4 — readiness probe has no checks.** `/health/ready` reports healthy with an empty check list
  because no dependency exists. Each adapter added in Volume 2.2 must register its own check.
- **G5 — authorization is intentionally open.** The fallback policy allows anonymous access; adding a
  deny-by-default policy requires the identity provider from Volume 3.
- **G6 — .NET SDK is not on the default sandbox PATH.** It was provisioned on demand; CI must pin
  .NET 9 explicitly. `scripts/verify-architecture.sh` runs build+test when `dotnet` is present and
  prints `SKIP` otherwise.
- **G7 — frontend still lives at the repository root** (assumption A1 from docs/23), unchanged.
