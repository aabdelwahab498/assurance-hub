# Python worker host — non-root runtime image.
FROM python:3.13-slim AS runtime
WORKDIR /app
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1
RUN useradd --create-home --uid 10001 asap
COPY --from=ghcr.io/astral-sh/uv:latest /uv /usr/local/bin/uv
COPY apps/workers/pyproject.toml ./
RUN uv pip install --system -r pyproject.toml
COPY apps/workers/workers ./workers
COPY apps/workers/shared ./shared
USER asap
CMD ["python", "-m", "workers.host"]
