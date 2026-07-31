#!/usr/bin/env bash
# Volume 1 validation checklist. Fails on any structural or dependency violation.
set -euo pipefail
root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
status=0

check() { if [ "$1" = "0" ]; then echo "PASS  $2"; else echo "FAIL  $2"; status=1; fi; }

for d in apps/backend apps/ai-platform apps/workers packages/contracts packages/shared packages/sdk \
         infrastructure/docker infrastructure/compose infrastructure/monitoring infrastructure/environments; do
  [ -d "$root/$d" ]; check $? "structure: $d"
done

# No business logic may exist in the backend bootstrap. The infrastructure runtime owns exactly one
# DbContext (PlatformDbContext) and it must declare no DbSet, i.e. no entity may exist yet.
! grep -rlE --include='*.cs' "class .*Controller|MapGet\(\"/api|IRepository" "$root/apps/backend/src" >/dev/null 2>&1
check $? "backend: no controllers, business endpoints or repositories"
[ "$(grep -rlE --include='*.cs' ": DbContext" "$root/apps/backend/src" | wc -l)" -eq 1 ]
check $? "backend: exactly one DbContext (the platform runtime context)"
! grep -rE --include='*.cs' "^[[:space:]]*(public|internal|protected)[[:space:]].*DbSet<" "$root/apps/backend/src" >/dev/null 2>&1
check $? "backend: no entities mapped (no DbSet declared)"

# Clean Architecture dependency rule.
! grep -q "Asap.Infrastructure" "$root/apps/backend/src/Application/Asap.Application.csproj"
check $? "layers: Application does not reference Infrastructure"
! grep -q "Asap.Application" "$root/apps/backend/src/Domain/Asap.Domain.csproj"
check $? "layers: Domain does not reference Application"
! grep -qE "ProjectReference" "$root/apps/backend/src/Shared/Asap.Shared.csproj"
check $? "layers: Shared has no internal references"

# Infrastructure runtime foundation (Volume 2.2).
for f in infrastructure/compose/docker-compose.yml infrastructure/compose/docker-compose.prod.yml \
         .github/workflows/backend.yml .github/workflows/python.yml; do
  [ -f "$root/$f" ]; check $? "infrastructure: $f"
done
! grep -qiE "password: *[a-z0-9]" "$root/infrastructure/compose/docker-compose.prod.yml"
check $? "infrastructure: production profile hardcodes no credential"

python3 -c "import ast,sys,pathlib; [ast.parse(p.read_text()) for p in pathlib.Path('$root/apps/ai-platform/app').rglob('*.py')]"
check $? "ai-platform: python sources parse"
python3 -c "import ast,sys,pathlib; [ast.parse(p.read_text()) for p in list(pathlib.Path('$root/apps/workers/workers').rglob('*.py'))+list(pathlib.Path('$root/apps/workers/shared').rglob('*.py'))]"
check $? "workers: python sources parse"

# Runtime verification (skipped when the .NET SDK is unavailable).
if command -v dotnet >/dev/null 2>&1; then
  dotnet build "$root/apps/backend/Asap.sln" -v q --nologo >/dev/null
  check $? "backend: solution builds"
  dotnet test "$root/apps/backend/Asap.sln" -v q --nologo >/dev/null
  check $? "backend: unit, integration and architecture tests pass"
else
  echo "SKIP  backend build/test (dotnet SDK not installed)"
fi

exit $status
