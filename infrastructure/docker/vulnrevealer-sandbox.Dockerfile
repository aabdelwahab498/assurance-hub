# Hardened isolated sandbox image for Assurance Hub's VulnRevealer engine.
# Non-root, stdlib-first deterministic execution, zero curl|bash, zero API keys.
FROM python:3.13-slim AS runtime

WORKDIR /app
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PYTHONUTF8=1 \
    PYTHONPATH=/app

RUN useradd --create-home --uid 10001 --shell /usr/sbin/nologin vulnrevealer \
    && mkdir -p /workspace /tmp/vulnrevealer \
    && chown -R vulnrevealer:vulnrevealer /workspace /tmp/vulnrevealer

COPY apps/workers/shared ./shared
COPY apps/workers/workers/reports ./workers/reports
COPY apps/workers/workers/security ./workers/security
COPY apps/workers/workers/__init__.py ./workers/__init__.py

USER 10001:10001
ENTRYPOINT ["python", "-m", "workers.security.vulnrevealer.cli_runner"]
