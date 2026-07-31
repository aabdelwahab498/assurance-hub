# Python worker host — architecture bootstrap image.
FROM python:3.13-slim AS runtime
WORKDIR /app
COPY --from=ghcr.io/astral-sh/uv:latest /uv /usr/local/bin/uv
COPY apps/workers/pyproject.toml ./
RUN uv pip install --system -r pyproject.toml
COPY apps/workers/workers ./workers
COPY apps/workers/shared ./shared
CMD ["python", "-m", "workers.host"]
