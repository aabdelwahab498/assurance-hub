# 26 — Identity Foundation (Volume 3.1)

## Scope

The first bounded context of the modular monolith: `apps/backend/src/Modules/Identity/`.
It owns authentication and the user record only. Organizations, roles, permissions, invitations
and password policies are explicitly out of scope and must not be introduced here.

## Layers

| Layer | Contents |
| --- | --- |
| `Domain/` | `User` aggregate, `UserSession` entity, `EmailAddress` value object, `UserStatus`, `IdentityErrors`, domain events |
| `Application/` | `IUserStore`, `ISessionStore`, `IPasswordHasher`, `ITokenService`, commands and queries |
| `Infrastructure/` | PBKDF2 hasher, JWT token service, EF Core mappings and stores, `IdentityOptions` |
| `Contracts/` | `UserDto`, `SessionDto`, `TokenPairDto`, `AuthenticationResultDto` |

## Use cases

Commands: `CreateUser`, `UpdateUserProfile`, `Login`, `RefreshToken`, `Logout`, `RevokeSession`.
Queries: `GetUserById`, `ListUserSessions`.
All return `Result`/`Result<T>`; no expected failure throws.

## HTTP surface (`/api/v1`)

| Method | Route | Auth |
| --- | --- | --- |
| POST | `/auth/login` | anonymous |
| POST | `/auth/refresh` | anonymous (refresh secret) |
| POST | `/auth/logout` | anonymous (refresh secret), idempotent |
| GET | `/users/me` | bearer |
| PUT | `/users/me` | bearer |
| GET | `/users/me/sessions` | bearer |
| DELETE | `/users/me/sessions/{sessionId}` | bearer, owner only |

## Security decisions

- Passwords are hashed with PBKDF2-HMAC-SHA256, 210k iterations, 16-byte salt, 32-byte key.
  The stored format `pbkdf2-sha256$iterations$salt$hash` carries its own iteration count, so the
  work factor can be raised later without invalidating existing credentials. Verification is
  constant-time.
- Refresh tokens are 256-bit CSPRNG secrets. Only their SHA-256 hash is persisted, so a database
  leak cannot be replayed. Every refresh rotates the secret and extends the session.
- Login failures are indistinguishable (`Invalid email or password.`) so the endpoint cannot be
  used to enumerate accounts. Logout on an unknown token returns success for the same reason.
- A suspended user cannot authenticate, and a refresh attempt on a suspended account revokes the
  session instead of renewing it.
- `Asap:Identity:SigningKey` is never defaulted: the token service refuses to start without a key
  of at least 32 bytes. Only `appsettings.Development.json` carries a clearly marked dev key.

## Architecture compliance

- The module references `Asap.Application` only; it never references `Asap.Infrastructure` or
  `Asap.Api`, as enforced by `LayerDependencyTests`.
- No type is named `*Repository` or `*Controller`; persistence ports are aggregate-specific stores.
- The module owns no `DbContext`. It advertises its EF configurations through the new
  `IPersistenceModelSource` port, and `PlatformDbContext` applies them at model-build time while
  still declaring zero `DbSet`. Stores depend on the base `DbContext`, which Infrastructure
  registers as an alias of `PlatformDbContext`.

## Follow-up

The .NET SDK was not resolvable in this session, so `dotnet build` / `dotnet test` were not
re-run after these changes; run `scripts/verify-architecture.sh` before merging.
Migrations for `identity_users` and `identity_sessions` are not generated yet.
