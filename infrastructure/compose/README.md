# Compose topology

Volume 1 declares the three platform applications only.

Data services are intentionally absent: connecting PostgreSQL, Redis, RabbitMQ, S3,
OpenSearch or a vector database is Volume 2 work and would violate the "no external
services connected" rule of this bootstrap.

Extension points already reserved in `docker-compose.yml`:

| Service | Volume | Consumed by |
| --- | --- | --- |
| postgres | 2 | backend (EF Core) |
| redis | 2 | backend (cache, idempotency) |
| rabbitmq | 2 | backend + workers (integration events) |
| minio (S3) | 3 | workers (artifacts) |
| opensearch | 4 | backend (global search) |
| vector db | 4 | ai-platform (RAG) |
