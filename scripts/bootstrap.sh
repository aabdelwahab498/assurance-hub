#!/usr/bin/env bash
# Restores every runtime in the monorepo. Safe to run repeatedly.
set -euo pipefail
root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

echo "==> backend (.NET 9)"
if command -v dotnet >/dev/null 2>&1; then
  dotnet restore "$root/apps/backend/Asap.sln"
else
  echo "    dotnet SDK not found — skipping (install .NET 9 SDK)"
fi

echo "==> ai-platform (Python 3.13)"
if command -v uv >/dev/null 2>&1; then
  (cd "$root/apps/ai-platform" && uv sync)
  (cd "$root/apps/workers" && uv sync)
else
  echo "    uv not found — skipping (install https://docs.astral.sh/uv/)"
fi
