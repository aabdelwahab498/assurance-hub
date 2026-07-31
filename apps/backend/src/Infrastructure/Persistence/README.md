EF Core / PostgreSQL adapters for the modular monolith.

Volume 2.2 provides infrastructure only:

| File | Purpose |
| --- | --- |
| `DatabaseOptions.cs` | Non-secret settings bound from `Asap:Database`; the connection string is injected |
| `PlatformDbContext.cs` | The single context. No `DbSet`, no entity, no table |
| `UnitOfWork.cs` | `IUnitOfWork` / `ITransaction` EF adapter with execution-strategy aware transactions |
| `PersistenceSetup.cs` | Registration + readiness probe wiring |
| `DesignTimeDbContextFactory.cs` | `dotnet ef` entry point; reads `ASAP_DATABASE_CONNECTIONSTRING` |
| `DatabaseHealthCheck.cs` | `CanConnectAsync` probe that degrades gracefully when the database is disabled |

Entities, configurations, migrations and repositories arrive with the first bounded context (Volume 3).

Migration workflow (once entities exist):

```bash
dotnet ef migrations add <Name> -p src/Infrastructure -s src/Api
dotnet ef database update -p src/Infrastructure -s src/Api
```
