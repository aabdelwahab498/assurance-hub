Broker adapters for the platform message bus.

| File | Purpose |
| --- | --- |
| `MessagingOptions.cs` | Transport selection, exchange names, retry policy settings |
| `InMemoryMessageBus.cs` | Default in-process transport (development, tests, no-broker deployments) |
| `RabbitMqMessageBus.cs` | RabbitMQ 7 transport: topic exchange + retry exchange + dead-letter exchange |
| `MessagingHealthCheck.cs` | Readiness probe that degrades gracefully without a broker |
| `MessagingSetup.cs` | Configuration-driven registration |

`IMessageBus` from `Asap.Shared.Abstractions` is the only contract the Application layer may depend on.
No business topic, event or consumer is declared in this volume; the transactional outbox dispatcher
lands with the first bounded context.
