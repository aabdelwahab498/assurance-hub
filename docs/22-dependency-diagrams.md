# 22 — Dependency Diagrams & Rules

## 1. Project dependency graph (ASP.NET Core)

```text
                         +-------------------+
                         |     Asap.Api      |  host, middleware, OpenAPI, health
                         +---------+---------+
                              |          |
                +-------------+          +-------------+
                v                                      v
      +---------------------+                 +------------------+
      | Asap.Infrastructure |                 |   Asap.Modules   | bounded contexts (folders)
      +----------+----------+                 +---------+--------+
                 |                                      |
                 +------------------+-------------------+
                                    v
                          +-------------------+
                          | Asap.Application  | CQRS abstractions, use cases
                          +---------+---------+
                                    v
                          +-------------------+
                          |    Asap.Domain    | aggregates, value objects, domain events
                          +---------+---------+
                                    v
                          +-------------------+
                          |    Asap.Shared    | result, errors, contexts (references nothing)
                          +-------------------+
```

Dependencies point **inward only**. Nothing references `Asap.Api`.

## 2. Allowed dependency matrix

| From \ To | Shared | Domain | Application | Modules | Infrastructure | Api |
| --- | --- | --- | --- | --- | --- | --- |
| Shared | — | no | no | no | no | no |
| Domain | yes | — | no | no | no | no |
| Application | yes | yes | — | no | no | no |
| Modules | yes | yes | yes | — | no | no |
| Infrastructure | yes | yes | yes | no | — | no |
| Api | yes | yes | yes | yes | yes | — |

Enforcement: `tests/Architecture.Tests/LayerDependencyTests.cs` asserts the matrix from the compiled
assembly reference graph, and `scripts/verify-architecture.sh` asserts it from the `.csproj` files
(so a violation is caught even without the .NET SDK installed). Circular references are impossible
because every project reference is a strict DAG edge toward an inner layer.

## 3. Runtime topology

```text
        browser
           |
           v
   +----------------+   HTTP (contracts, OpenAPI)   +------------------+
   |  frontend (TS) | ----------------------------> |   Asap.Api (.NET)|
   +----------------+                               +--------+---------+
                                                             | (Volume 2: broker + HTTP)
                                        +--------------------+-------------------+
                                        v                                        v
                              +--------------------+                   +--------------------+
                              | ai-platform (Py)   |                   |   workers (Py)     |
                              +--------------------+                   +--------------------+
```

`x-correlation-id` is minted at the API edge and propagated to every downstream runtime.

## 4. Module extraction path

Each folder under `src/Modules/<Context>` already owns the four layers it needs
(`Domain`, `Application`, `Infrastructure`, `Contracts`). Extraction to its own assembly is a
project-file change plus a folder move; extraction to a service additionally requires replacing the
in-process `IEventBus` implementation with a broker adapter. No code moves across layers, which is
why modules are folders — not projects — in Volume 1.
