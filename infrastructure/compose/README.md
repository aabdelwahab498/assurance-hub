# Compose topology

Two files, one topology:

| File | Purpose |
| --- | --- |
| `docker-compose.yml` | Development profile: API, AI platform, workers **plus** PostgreSQL, Redis and RabbitMQ with persistent volumes |
| `docker-compose.prod.yml` | Production profile structure: pre-built images, replicas, resource limits, secret-manager injected configuration |

```bash
# development
docker compose -f docker-compose.yml up -d

# production structure (values come from the secret manager)
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d
```

## Configuration flow

Every backend setting is bound from the `Asap` configuration section, so an environment variable
overrides it with the double-underscore convention:

```text
Asap:Database:ConnectionString  ->  ASAP__DATABASE__CONNECTIONSTRING
Asap:Cache:Provider             ->  ASAP__CACHE__PROVIDER
Asap:Messaging:Transport        ->  ASAP__MESSAGING__TRANSPORT
```

Development credentials in `docker-compose.yml` are local placeholders (`asap`/`asap`).
Production credentials are injected at deploy time and are never committed.

## Persistent volumes

| Volume | Service | Contents |
| --- | --- | --- |
| `postgres-data` | postgres | Cluster data directory |
| `redis-data` | redis | AOF persistence |
| `rabbitmq-data` | rabbitmq | Queue and exchange definitions |

## Still deferred

| Service | Volume | Consumed by |
| --- | --- | --- |
| minio (S3) | 3 | workers (artifacts) |
| opensearch | 4 | backend (global search) |
| vector db | 4 | ai-platform (RAG) |
| otel-collector | 2.3 | all runtimes (OTLP export) |
